'use client'

import { useRef, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useKeyboardControls } from '@react-three/drei'
import * as THREE from 'three'
import type { Group } from 'three'
import { usePlayerControls, type Controls } from './usePlayerControls'
import { FENCE_HALF } from '@/lib/world/districts'
import { feel, playerCommands, addTrauma, emitDust, damp } from '@/lib/world/feel'
import Avatar, { createPose, GroundRing } from './Avatar'
import { OBSTACLES } from './worldConfig'
import { game } from '@/lib/world/gameState'
import { pushOut } from '@/lib/world/collision'

// Movement tuning. Speeds are world units per second; rates are per-second
// smoothing constants fed to damp(), so the feel is the same at any frame rate.
const MAX_SPEED = 5
const ACCEL_RATE = 9 // how quickly we reach the input velocity
const DECEL_RATE = 5 // lower than accel, so the character slides a touch when stopping
const TURN_RATE = 12
const DASH_SPEED = 15
const DASH_TIME = 0.18
const DASH_COOLDOWN = 0.7
const ARRIVE_RADIUS = 0.25
const STRIDE_RATE = 4.5 // stride phase (radians) per world unit travelled
const BOUNDARY = FENCE_HALF - 0.4
const KNOCK_TIME = 0.22 // how long a bot's shove overrides the player's control

interface CharacterProps {
  characterRef: React.RefObject<Group | null>
  walkTarget: React.MutableRefObject<THREE.Vector3 | null>
  /** Set to true by a double-click; consumed on the next frame. */
  dashRequest: React.MutableRefObject<boolean>
}

const _input = new THREE.Vector3()
const _desired = new THREE.Vector3()
const _toTarget = new THREE.Vector3()

/** Smallest signed difference between two angles, in -PI..PI. */
function angleDelta(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}

export default function Character({ characterRef, walkTarget, dashRequest }: CharacterProps) {
  const [pose] = useState(createPose)
  const controls = usePlayerControls()
  const leanRef = useRef<Group>(null)
  const m = useRef({
    velocity: new THREE.Vector3(),
    heading: 0,
    prevSpeed: 0,
    dashTimer: 0,
    cooldown: 0,
    squash: 0, // spring offset: + is stretched tall, - is squashed flat
    squashVel: 0,
    dustTimer: 0,
    wasFast: false,
  }).current

  // Subscribe to the dash key directly rather than reading it from render state:
  // a quick tap can press and release between two frames and would be missed.
  const [subscribeKeys] = useKeyboardControls<Controls>()
  useEffect(
    () => subscribeKeys(s => s.dash, pressed => { if (pressed) dashRequest.current = true }),
    [subscribeKeys, dashRequest],
  )

  useFrame(({ camera }, delta) => {
    const char = characterRef.current
    if (!char) return
    const dt = Math.min(delta, 1 / 20)
    const v = m.velocity

    // 1. Read intent: keys win over click-to-walk.
    _input.set(0, 0, 0)
    if (controls.forward) _input.z -= 1
    if (controls.back) _input.z += 1
    if (controls.left) _input.x -= 1
    if (controls.right) _input.x += 1
    const hasKeys = _input.lengthSq() > 0
    let targetSpeed = MAX_SPEED

    if (hasKeys) {
      walkTarget.current = null
      _input.normalize()
    } else if (walkTarget.current) {
      // A target inside something solid (say, a click on a project) becomes the
      // nearest point on its edge, on the side the character is coming from.
      const t = walkTarget.current
      for (const o of OBSTACLES) {
        if (o.kind !== 'circle' || Math.hypot(t.x - o.x, t.z - o.z) >= o.r) continue
        const dx = char.position.x - o.x
        const dz = char.position.z - o.z
        const dist = Math.hypot(dx, dz) || 1
        t.set(o.x + (dx / dist) * (o.r + 0.05), 0, o.z + (dz / dist) * (o.r + 0.05))
      }
      // Then nudge it clear of anything else, such as a raised diorama's steps.
      for (const o of OBSTACLES) pushOut(t, o)
      _toTarget.copy(walkTarget.current).sub(char.position)
      _toTarget.y = 0
      const dist = _toTarget.length()
      if (dist > ARRIVE_RADIUS) {
        _input.copy(_toTarget).divideScalar(dist)
        // Arrive: ease off over the last couple of metres instead of stopping dead.
        targetSpeed = Math.min(MAX_SPEED, dist * 2.5 + 0.6)
      } else {
        walkTarget.current = null
      }
    }
    const hasIntent = _input.lengthSq() > 0
    _desired.copy(_input).multiplyScalar(hasIntent ? targetSpeed : 0)

    // 2. Dash: queued by the dash key or a double-click.
    const wantsDash = dashRequest.current
    dashRequest.current = false
    m.cooldown -= dt
    if (wantsDash && m.cooldown <= 0) {
      const dirX = hasIntent ? _input.x : Math.sin(m.heading)
      const dirZ = hasIntent ? _input.z : Math.cos(m.heading)
      v.set(dirX, 0, dirZ).multiplyScalar(DASH_SPEED)
      m.dashTimer = DASH_TIME
      m.cooldown = DASH_COOLDOWN
      m.squashVel += 9
      addTrauma(0.35)
      feel.dashKick = 1
      emitDust(char.position.x, char.position.z, 14, 2.2)
    }

    // 2b. Orders from the bots: a warp home beats a knock back.
    if (playerCommands.warp) {
      playerCommands.warp = false
      playerCommands.knock = null
      char.position.set(0, 0, 0)
      v.set(0, 0, 0)
      walkTarget.current = null
      m.dashTimer = 0
      m.squashVel += 12
      emitDust(0, 0, 18, 2.4)
    } else if (playerCommands.knock) {
      v.set(playerCommands.knock.x, 0, playerCommands.knock.z)
      playerCommands.knock = null
      walkTarget.current = null
      // Reuse the dash timer: it holds the velocity briefly before control returns.
      m.dashTimer = KNOCK_TIME
      m.squashVel -= 8
      emitDust(char.position.x, char.position.z, 10, 1.6)
    }

    // 3. Integrate velocity. A dash holds its speed briefly, then normal control resumes.
    if (m.dashTimer > 0) {
      m.dashTimer -= dt
      if (m.dashTimer <= 0) m.squashVel -= 6 // land the dash with a squash
    } else {
      v.lerp(_desired, damp(hasIntent ? ACCEL_RATE : DECEL_RATE, dt))
    }

    char.position.addScaledVector(v, dt)
    if (Math.abs(char.position.x) > BOUNDARY) {
      char.position.x = Math.sign(char.position.x) * BOUNDARY
      v.x = 0
    }
    if (Math.abs(char.position.z) > BOUNDARY) {
      char.position.z = Math.sign(char.position.z) * BOUNDARY
      v.z = 0
    }
    if (walkTarget.current) {
      walkTarget.current.x = THREE.MathUtils.clamp(walkTarget.current.x, -BOUNDARY, BOUNDARY)
      walkTarget.current.z = THREE.MathUtils.clamp(walkTarget.current.z, -BOUNDARY, BOUNDARY)
    }

    // Projects and the monument are solid: push back out to the edge, and drop the
    // part of the velocity heading inwards so the character slides round instead of sticking.
    for (const o of OBSTACLES) {
      const hit = pushOut(char.position, o)
      if (!hit) continue
      const inward = v.x * hit.nx + v.z * hit.nz
      if (inward < 0) {
        v.x -= hit.nx * inward
        v.z -= hit.nz * inward
      }
    }

    const speed = Math.hypot(v.x, v.z)
    const accel = (speed - m.prevSpeed) / dt
    m.prevSpeed = speed

    // 4. Face the direction of travel, and measure how fast we're turning for the lean.
    // While celebrating and standing still, turn to face the camera so the cheer is seen.
    const { phase } = game.get()
    const cheering = phase === 'finale' || phase === 'ended'
    let turnRate = 0
    if (speed > 0.2) {
      const step = angleDelta(m.heading, Math.atan2(v.x, v.z)) * damp(TURN_RATE, dt)
      m.heading += step
      turnRate = step / dt
    } else if (cheering) {
      const toCamera = Math.atan2(camera.position.x - char.position.x, camera.position.z - char.position.z)
      m.heading += angleDelta(m.heading, toCamera) * damp(4, dt)
    }
    char.rotation.set(0, m.heading, 0)

    // 5. Lean into turns and acceleration. Positive turnRate is a left turn, and the
    //    model's left is local +x, so roll is negative to tip the head that way.
    if (leanRef.current) {
      const speedFactor = Math.min(speed / MAX_SPEED, 1)
      const roll = THREE.MathUtils.clamp(-turnRate * 0.06, -0.35, 0.35) * speedFactor
      const pitch = THREE.MathUtils.clamp(accel * 0.02, -0.15, 0.2) + (m.dashTimer > 0 ? 0.3 : 0)
      leanRef.current.rotation.z += (roll - leanRef.current.rotation.z) * damp(10, dt)
      leanRef.current.rotation.x += (pitch - leanRef.current.rotation.x) * damp(10, dt)

      // Squash and stretch on a damped spring, so dashes pop and land.
      m.squashVel += (-180 * m.squash - 14 * m.squashVel) * dt
      m.squash += m.squashVel * dt
      const sq = THREE.MathUtils.clamp(m.squash, -0.6, 0.6)
      leanRef.current.scale.set(1 - sq * 0.08, 1 + sq * 0.14, 1 - sq * 0.08)
    }

    // 6. Dust: a trail while running, and a skid puff when stopping from speed.
    if (speed > 2.5) {
      m.dustTimer -= dt * speed
      if (m.dustTimer <= 0) {
        emitDust(char.position.x, char.position.z, 1, 0.35)
        m.dustTimer = 1.1
      }
    }
    if (m.wasFast && !hasIntent && speed < 2.5 && m.dashTimer <= 0) {
      emitDust(char.position.x + v.x * 0.1, char.position.z + v.z * 0.1, 5, 0.9)
    }
    m.wasFast = speed > 4

    // 7. Pose: the avatar animates itself from these numbers.
    pose.phase += speed * dt * STRIDE_RATE
    pose.speed = Math.min(speed / MAX_SPEED, 1)
    pose.dashing = m.dashTimer > 0
    pose.cheering = cheering

    // 8. Flicker while bots can't touch us, so the grace period is visible. The finale also
    // holds bots off, but that isn't a grace period, so the robot stays solid while it cheers.
    if (feel.invulnerable > 0) feel.invulnerable = Math.max(0, feel.invulnerable - dt)
    if (leanRef.current) {
      leanRef.current.visible = cheering || feel.invulnerable <= 0 || Math.sin(feel.invulnerable * 40) > -0.3
    }

    feel.speed = speed
    feel.vx = v.x
    feel.vz = v.z
  })

  return (
    <group ref={characterRef}>
      {/* Outside the lean group, so turns and dashes never tip it into the floor. */}
      <GroundRing />
      <group ref={leanRef}>
        <Avatar pose={pose} />
      </group>
    </group>
  )
}
