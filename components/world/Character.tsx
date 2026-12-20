'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations, useKeyboardControls } from '@react-three/drei'
import * as THREE from 'three'
import type { Group } from 'three'
import { usePlayerControls, type Controls } from './usePlayerControls'
import { FENCE_HALF } from './Fence'
import { feel, addTrauma, emitDust, damp } from '@/lib/world/feel'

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
const WALK_CLIP_SPEED = 4 // ground speed at which the walk clip's feet don't slide
const BOUNDARY = FENCE_HALF - 0.4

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

const gradientMap = (() => {
  const map = new THREE.DataTexture(new Uint8Array([60, 160]), 2, 1)
  map.needsUpdate = true
  return map
})()

export default function Character({ characterRef, walkTarget, dashRequest }: CharacterProps) {
  const { scene, animations } = useGLTF('/character.glb')

  const strippedAnimations = useMemo(() =>
    animations.map(clip => {
      const cloned = clip.clone()
      cloned.tracks = cloned.tracks.filter(
        track => !(track.name.toLowerCase().includes('hips') && track.name.endsWith('.position'))
      )
      return cloned
    }),
    [animations]
  )

  const { actions } = useAnimations(strippedAnimations, characterRef)
  const isWalking = useRef(false)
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

  useEffect(() => {
    if (actions.idle) actions.idle.reset().fadeIn(0.3).play()
  }, [actions])

  // Subscribe to the dash key directly rather than reading it from render state:
  // a quick tap can press and release between two frames and would be missed.
  const [subscribeKeys] = useKeyboardControls<Controls>()
  useEffect(
    () => subscribeKeys(s => s.dash, pressed => { if (pressed) dashRequest.current = true }),
    [subscribeKeys, dashRequest],
  )

  // Match the flat toon-shaded environment instead of Mixamo's default PBR look.
  useEffect(() => {
    scene.traverse(child => {
      if (!(child instanceof THREE.Mesh)) return
      const current = child.material as THREE.MeshStandardMaterial
      if (!(current instanceof THREE.MeshToonMaterial)) {
        child.material = new THREE.MeshToonMaterial({
          color: current.color ?? new THREE.Color('#ffffff'),
          map: current.map ?? null,
          gradientMap,
        })
      }
      child.castShadow = true
      child.receiveShadow = true
    })
  }, [scene])

  useFrame((_, delta) => {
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

    const speed = Math.hypot(v.x, v.z)
    const accel = (speed - m.prevSpeed) / dt
    m.prevSpeed = speed

    // 4. Face the direction of travel, and measure how fast we're turning for the lean.
    let turnRate = 0
    if (speed > 0.2) {
      const step = angleDelta(m.heading, Math.atan2(v.x, v.z)) * damp(TURN_RATE, dt)
      m.heading += step
      turnRate = step / dt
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

    // 7. Animation: blend idle and walk, and match the walk cycle to ground speed.
    const moving = speed > 0.35
    if (moving !== isWalking.current) {
      isWalking.current = moving
      if (moving) {
        actions.idle?.fadeOut(0.2)
        actions.walk?.reset().fadeIn(0.2).play()
      } else {
        actions.walk?.fadeOut(0.25)
        actions.idle?.reset().fadeIn(0.25).play()
      }
    }
    if (actions.walk) {
      actions.walk.timeScale = THREE.MathUtils.clamp(speed / WALK_CLIP_SPEED, 0.5, m.dashTimer > 0 ? 2.6 : 1.6)
    }

    feel.speed = speed
    feel.vx = v.x
    feel.vz = v.z
  })

  return (
    <group ref={characterRef}>
      <group ref={leanRef}>
        <primitive object={scene} />
      </group>
    </group>
  )
}
