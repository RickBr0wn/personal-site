'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Outlines } from '@react-three/drei'
import * as THREE from 'three'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import { OBSTACLES, BOT_REPLIES } from './worldConfig'
import SpeechBubble from './SpeechBubble'
import { feel, playerCommands, addTrauma, damp } from '@/lib/world/feel'
import { game } from '@/lib/world/gameState'
import { WORLD } from '@/lib/world/palette'
import { toonGradientMap } from '@/lib/world/toonGradient'
import { pushOut } from '@/lib/world/collision'

// Gentle by design: bots are slower than the player (5) and give up quickly,
// so walking away always works and a dash makes it easy.
const AGGRO_RADIUS = 5 // start chasing inside this
const GIVE_UP_RADIUS = 7.5 // stop chasing beyond this
const LEASH = 10 // never chase further than this from home
const SAFE_CENTRE = 3.5 // the spawn point is always safe
const CHASE_SPEED = 3.6
const RETURN_SPEED = 2.4
const PATROL_SPEED = 1.3
const PATROL_RANGE = 2.5
const CATCH_RADIUS = 0.8
const KNOCK_SPEED = 13
const STUN_TIME = 1.4 // after a catch, the bot backs off and dozes
const GRACE_TIME = 1.6 // the player can't be caught again for this long
const HOVER_Y = 0.9
const ALERT_TIME = 0.35 // the "spotted you" hop before a chase starts
const REPLY_DELAY = 0.7 // a beat after the player's cry, so it reads as an answer
const REPLY_TIME = 2.2
const BOT_ACCENT = 'rgba(255, 150, 70, 0.75)' // matches the alert eye

/** Homes sit in open ground, well clear of the centre, the projects and each other. */
// One per quarter of the stage, each at least 7.5 from every project so patrols stay out of level triggers.
const HOMES = [
  new THREE.Vector3(9.5, 0, -3),
  new THREE.Vector3(-14, 0, -3.5),
  new THREE.Vector3(13, 0, 14),
  new THREE.Vector3(-5, 0, -16),
]

const EYE_CALM: [number, number, number] = [0.5, 1.6, 2.2]
const EYE_ALERT: [number, number, number] = [2.6, 0.9, 0.3]

type Mode = 'patrol' | 'alert' | 'chase' | 'return' | 'stunned'

interface PatrolBotsProps {
  characterRef: React.RefObject<Group | null>
  /** A bot caught the player. `respawned` is true when that used the last life. */
  onCaught: (respawned: boolean) => void
  /** A bot has just spotted the player. Returns true if the player cried for help, so the bot answers. */
  onSpotted: () => boolean
}

export default function PatrolBots({ characterRef, onCaught, onSpotted }: PatrolBotsProps) {
  return (
    <>
        {HOMES.map((home, i) => (
          <PatrolBot key={i} home={home} seed={i * 2.3} characterRef={characterRef} onCaught={onCaught} onSpotted={onSpotted} />
        ))}
    </>
  )
}

const _toPlayer = new THREE.Vector3()
const _desired = new THREE.Vector3()

interface PatrolBotProps extends PatrolBotsProps {
  home: THREE.Vector3
  seed: number
}

function PatrolBot({ home, seed, characterRef, onCaught, onSpotted }: PatrolBotProps) {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const eyeMat = useRef<MeshBasicMaterial>(null)
  const shadow = useRef<Mesh>(null)
  const [reply, setReply] = useState<string | null>(null)

  useEffect(() => {
    if (!reply) return
    const id = setTimeout(() => setReply(null), REPLY_TIME * 1000)
    return () => clearTimeout(id)
  }, [reply])
  const s = useMemo(
    () => ({
      pos: home.clone(),
      vel: new THREE.Vector3(),
      target: home.clone(),
      mode: 'patrol' as Mode,
      timer: 1 + seed,
      heading: 0,
      alertness: 0, // 0 calm .. 1 chasing, smoothed for the eye colour
      hop: 0,
      replyAt: null as number | null, // clock time to answer a cry, if one is due
    }),
    [home, seed],
  )

  useFrame(({ clock }, delta) => {
    const char = characterRef.current
    const group = root.current
    if (!char || !group) return
    const dt = Math.min(delta, 1 / 20)
    const t = clock.getElapsedTime()

    _toPlayer.set(char.position.x - s.pos.x, 0, char.position.z - s.pos.z)
    const toPlayer = _toPlayer.length()
    const playerFromHome = Math.hypot(char.position.x - home.x, char.position.z - home.z)
    // Projects and the centre are safe: a bot never chases anyone reading a level card.
    const playerSafe = game.get().level !== null || Math.hypot(char.position.x, char.position.z) < SAFE_CENTRE

    // 1. Decide what to do.
    s.timer -= dt
    switch (s.mode) {
      case 'patrol':
        if (!playerSafe && toPlayer < AGGRO_RADIUS && playerFromHome < LEASH) {
          s.mode = 'alert'
          s.timer = ALERT_TIME
          s.hop = 1
          if (onSpotted()) s.replyAt = t + REPLY_DELAY
        } else if (s.timer <= 0) {
          // Drift to a new spot near home every few seconds.
          const a = Math.random() * Math.PI * 2
          const r = Math.random() * PATROL_RANGE
          s.target.set(home.x + Math.cos(a) * r, 0, home.z + Math.sin(a) * r)
          s.timer = 2.5 + Math.random() * 2.5
        }
        break
      case 'alert':
        if (s.timer <= 0) s.mode = 'chase'
        break
      case 'chase':
        if (playerSafe || toPlayer > GIVE_UP_RADIUS || playerFromHome > LEASH) s.mode = 'return'
        break
      case 'return':
        if (s.pos.distanceTo(home) < 0.5) {
          s.mode = 'patrol'
          s.timer = 1
        }
        break
      case 'stunned':
        if (s.timer <= 0) s.mode = 'return'
        break
    }

    // Answer the cry. setState runs once per reply, not every frame.
    if (s.replyAt !== null && t >= s.replyAt) {
      s.replyAt = null
      setReply(BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)])
    }

    // 2. Steer.
    let speed = 0
    if (s.mode === 'patrol') {
      _desired.copy(s.target).sub(s.pos)
      speed = _desired.length() > 0.3 ? PATROL_SPEED : 0
    } else if (s.mode === 'chase') {
      _desired.copy(_toPlayer)
      speed = CHASE_SPEED
    } else if (s.mode === 'return') {
      _desired.copy(home).sub(s.pos)
      speed = RETURN_SPEED
    } else {
      _desired.set(0, 0, 0)
    }
    _desired.y = 0
    if (_desired.lengthSq() > 1e-6) _desired.normalize().multiplyScalar(speed)
    s.vel.lerp(_desired, damp(s.mode === 'chase' ? 3 : 4, dt))
    s.pos.addScaledVector(s.vel, dt)
    for (const o of OBSTACLES) pushOut(s.pos, o)

    // 3. Catch.
    if (s.mode === 'chase' && toPlayer < CATCH_RADIUS && feel.invulnerable <= 0) {
      const dir = toPlayer > 1e-3 ? _toPlayer.divideScalar(toPlayer) : _toPlayer.set(0, 0, 1)
      feel.invulnerable = GRACE_TIME
      addTrauma(0.55)
      const respawned = game.loseLife()
      if (respawned) playerCommands.warp = true
      else playerCommands.knock = { x: dir.x * KNOCK_SPEED, z: dir.z * KNOCK_SPEED }
      s.vel.set(-dir.x * 3, 0, -dir.z * 3) // bounce off the player too
      s.mode = 'stunned'
      s.timer = STUN_TIME
      onCaught(respawned)
    }

    // 4. Present: face the way it's going (or the player when alerted), hover and bob.
    const faceX = s.mode === 'alert' ? _toPlayer.x : s.vel.x
    const faceZ = s.mode === 'alert' ? _toPlayer.z : s.vel.z
    if (faceX * faceX + faceZ * faceZ > 0.01) {
      const want = Math.atan2(faceX, faceZ)
      s.heading += Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading)) * damp(8, dt)
    }
    s.hop = Math.max(0, s.hop - dt * 3)
    const stunned = s.mode === 'stunned'
    const bob = Math.sin(t * 2.4 + seed) * 0.08
    group.position.set(s.pos.x, 0, s.pos.z)
    if (body.current) {
      body.current.position.y = HOVER_Y + bob + Math.sin(s.hop * Math.PI) * 0.35 - (stunned ? 0.25 : 0)
      body.current.rotation.set(
        Math.min(s.vel.length() * 0.06, 0.25), // tip forward into the chase
        s.heading,
        stunned ? Math.sin(t * 9) * 0.25 : 0, // dizzy wobble
      )
    }
    if (shadow.current) shadow.current.scale.setScalar(1 - bob * 0.8)

    const wantAlert = s.mode === 'alert' || s.mode === 'chase' ? 1 : 0
    s.alertness += (wantAlert - s.alertness) * damp(6, dt)
    if (eyeMat.current) {
      const k = s.alertness
      const dim = stunned ? 0.35 : 1
      eyeMat.current.color.setRGB(
        THREE.MathUtils.lerp(EYE_CALM[0], EYE_ALERT[0], k) * dim,
        THREE.MathUtils.lerp(EYE_CALM[1], EYE_ALERT[1], k) * dim,
        THREE.MathUtils.lerp(EYE_CALM[2], EYE_ALERT[2], k) * dim,
      )
    }
  })

  return (
    <>
    <group ref={root} position={[home.x, 0, home.z]}>
      {/* Soft contact shadow, so it reads as hovering rather than floating anywhere. */}
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.02}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <group ref={body} position-y={HOVER_Y}>
        {/* Round shell, so it can't be mistaken for the player's boxy runner. */}
        <mesh castShadow>
          <sphereGeometry args={[0.38, 24, 18]} />
          <meshToonMaterial color="#3a2f35" gradientMap={toonGradientMap} />
          <Outlines thickness={0.02} color={WORLD.edge} />
        </mesh>
        {/* Belly fin */}
        <mesh position-y={-0.36} rotation-x={Math.PI}>
          <coneGeometry args={[0.14, 0.22, 12]} />
          <meshToonMaterial color={WORLD.edge} gradientMap={toonGradientMap} />
        </mesh>
        {/* Single eye: cool blue on patrol, warm orange when it's after you. */}
        <mesh position={[0, 0.05, 0.33]}>
          <sphereGeometry args={[0.12, 16, 12]} />
          <meshBasicMaterial ref={eyeMat} color={EYE_CALM} toneMapped={false} />
        </mesh>
        {/* Little ear fins */}
        {[1, -1].map(side => (
          <mesh key={side} position={[side * 0.38, 0.08, 0]} rotation-z={side * -0.5}>
            <boxGeometry args={[0.16, 0.05, 0.22]} />
            <meshToonMaterial color={WORLD.edge} gradientMap={toonGradientMap} />
          </mesh>
        ))}
      </group>
    </group>
    {/* A sibling, not a child: the bubble copies the bot's world position itself. */}
    {reply && <SpeechBubble targetRef={root} line={reply} height={2.2} accent={BOT_ACCENT} minWidth={140} />}
    </>
  )
}
