'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Outlines } from '@react-three/drei'
import * as THREE from 'three'
import type { Group, Mesh } from 'three'
import { WORLD, VOLT_GLOW } from '@/lib/world/palette'
import { toonGradientMap } from '@/lib/world/toonGradient'

/**
 * What the movement code tells the avatar each frame. The avatar has no idea how
 * it moves; it only turns these numbers into a pose.
 */
export interface AvatarPose {
  /** Stride phase in radians, advanced by distance travelled so feet keep pace with the ground. */
  phase: number
  /** 0..1, ground speed relative to max speed. */
  speed: number
  /** True for the short burst of a dash. */
  dashing: boolean
  /** True while the run's finale plays: hop and punch the air. */
  cheering: boolean
}

export function createPose(): AvatarPose {
  return { phase: 0, speed: 0, dashing: false, cheering: false }
}

const STRIDE = 0.25 // how far each foot reaches forward and back
const LIFT = 0.13 // foot lift at the top of a step
const HAND_X = 0.36
const HAND_Y = 0.82
const FOOT_X = 0.14
const FOOT_Y = 0.06

const SHELL = '#2b2e37'
const _raised = new THREE.Vector3()
const CHEER_RATE = 6.5 // hops per second, in radians of a sine: a hop every half turn
const HOP = 0.22

function Shell({ color = SHELL }: { color?: string }) {
  return <meshToonMaterial color={color} gradientMap={toonGradientMap} />
}

/** Thin lime outline so the silhouette holds up against the dark floor. */
function Rim() {
  return <Outlines thickness={0.018} color={WORLD.volt} transparent opacity={0.8} />
}

function Glow() {
  return <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} />
}

/**
 * Lime floor ring that keeps the player readable on the dark stage. Render it
 * outside anything that leans or squashes the avatar, so it stays flat on the floor.
 */
export function GroundRing() {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.015}>
      <ringGeometry args={[0.42, 0.47, 40]} />
      <meshBasicMaterial color={WORLD.volt} transparent opacity={0.35} depthWrite={false} />
    </mesh>
  )
}

/**
 * The player: a small ink-coloured runner with a glowing visor and floating hands
 * and feet. Built from primitives so it shares the stage's palette and toon
 * shading, and animated procedurally because there are no limbs to rig.
 * Forward is local +z, feet sit at y = 0.
 */
export default function Avatar({ pose }: { pose: AvatarPose }) {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const head = useRef<Group>(null)
  const visor = useRef<Mesh>(null)
  const spine = useRef<Mesh>(null)
  const footL = useRef<Group>(null)
  const footR = useRef<Group>(null)
  const handL = useRef<Mesh>(null)
  const handR = useRef<Mesh>(null)
  const blink = useRef({ next: 2.5, until: 0 })
  // Smoothed copies, so switching between idle, walk and dash never pops.
  const s = useRef({ speed: 0, dash: 0, cheer: 0 }).current

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 1 / 20)
    const t = clock.getElapsedTime()
    s.speed += (pose.speed - s.speed) * (1 - Math.exp(-10 * dt))
    s.dash += ((pose.dashing ? 1 : 0) - s.dash) * (1 - Math.exp(-18 * dt))
    // A cheer only shows while standing; walking off blends it away.
    s.cheer += ((pose.cheering ? 1 - pose.speed : 0) - s.cheer) * (1 - Math.exp(-6 * dt))

    const p = pose.phase
    const walk = s.speed
    const idle = 1 - walk
    const sinP = Math.sin(p)
    const cosP = Math.cos(p)
    const tuck = s.dash
    const cheer = s.cheer
    const hop = Math.abs(Math.sin(t * CHEER_RATE))

    // Celebrate: the whole robot hops, landing on every half turn of the sine.
    if (root.current) root.current.position.y = hop * HOP * cheer

    // Feet: each foot lifts while it swings forward, then plants and slides back.
    if (footL.current && footR.current) {
      footL.current.position.set(FOOT_X, FOOT_Y + Math.max(0, cosP) * LIFT * walk + tuck * 0.12, sinP * STRIDE * walk - tuck * 0.12)
      footR.current.position.set(-FOOT_X, FOOT_Y + Math.max(0, -cosP) * LIFT * walk + tuck * 0.12, -sinP * STRIDE * walk - tuck * 0.12)
      footL.current.rotation.x = -cosP * 0.4 * walk
      footR.current.rotation.x = cosP * 0.4 * walk
    }

    // Body: two bobs per stride, a twist against the stride, a slow breath at rest.
    const breath = Math.sin(t * 2.2) * 0.015 * idle
    if (body.current) {
      body.current.position.y = Math.abs(sinP) * 0.05 * walk + breath - tuck * 0.06
      body.current.rotation.y = sinP * 0.14 * walk
    }

    // Hands swing against the feet, drift when idle and trail behind on a dash.
    const float = Math.sin(t * 1.8) * 0.035 * idle
    if (handL.current && handR.current) {
      handL.current.position.set(
        HAND_X + tuck * 0.06,
        HAND_Y + float + Math.max(0, sinP) * 0.06 * walk + tuck * 0.12,
        -sinP * 0.2 * walk - tuck * 0.35,
      )
      handR.current.position.set(
        -HAND_X - tuck * 0.06,
        HAND_Y + Math.sin(t * 1.8 + 1.3) * 0.035 * idle + Math.max(0, -sinP) * 0.06 * walk + tuck * 0.12,
        sinP * 0.2 * walk - tuck * 0.35,
      )
      // Both hands up over the head, pumping in turn.
      const pump = Math.sin(t * CHEER_RATE * 2) * 0.09
      handL.current.position.lerp(_raised.set(HAND_X * 0.8, HAND_Y + 0.95 + pump, 0.06), cheer)
      handR.current.position.lerp(_raised.set(-HAND_X * 0.8, HAND_Y + 0.95 - pump, 0.06), cheer)
    }

    // Head lags the body a touch and looks around a little at rest.
    if (head.current) {
      head.current.rotation.y = -sinP * 0.08 * walk + Math.sin(t * 0.6) * 0.25 * idle * idle
      // Look up at the sky and wobble with each hop.
      head.current.rotation.x = tuck * 0.15 - 0.3 * cheer
      head.current.rotation.z = Math.sin(t * CHEER_RATE) * 0.14 * cheer
    }

    // Blink the visor every few seconds.
    const b = blink.current
    if (t > b.next) {
      b.until = t + 0.11
      b.next = t + 2.5 + Math.random() * 3
    }
    if (visor.current) {
      // Cheering: no blinks, a happy pulse instead.
      visor.current.scale.y = t < b.until && cheer < 0.5 ? 0.15 : 1
      visor.current.scale.x = 1 + Math.sin(t * 18) * 0.12 * cheer
    }

    // The back strip pulses faster with effort, and flares on a dash.
    if (spine.current) spine.current.scale.y = 0.85 + Math.sin(t * (3 + walk * 6)) * 0.15 + tuck * 0.3
  })

  return (
    <group ref={root}>
      <group ref={footL}>
        <RoundedBox args={[0.17, 0.1, 0.28]} radius={0.045} smoothness={3} castShadow>
          <Shell />
        </RoundedBox>
      </group>
      <group ref={footR}>
        <RoundedBox args={[0.17, 0.1, 0.28]} radius={0.045} smoothness={3} castShadow>
          <Shell />
        </RoundedBox>
      </group>

      <group ref={body}>
        {/* Torso */}
        <mesh position-y={0.84} castShadow>
          <capsuleGeometry args={[0.24, 0.3, 6, 16]} />
          <Shell />
          <Rim />
        </mesh>
        {/* Bone belt and a glowing strip down the back */}
        <mesh position-y={0.68} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.235, 0.025, 8, 32]} />
          <Shell color={WORLD.bone} />
        </mesh>
        <mesh ref={spine} position={[0, 0.95, -0.236]} rotation-y={Math.PI}>
          <planeGeometry args={[0.05, 0.3]} />
          <Glow />
        </mesh>

        <group ref={head} position-y={1.5}>
          <RoundedBox args={[0.52, 0.42, 0.46]} radius={0.12} smoothness={4} castShadow>
            <Shell />
            <Rim />
          </RoundedBox>
          {/* Visor */}
          <RoundedBox ref={visor} args={[0.42, 0.11, 0.04]} radius={0.02} smoothness={2} position={[0, 0.02, 0.225]}>
            <Glow />
          </RoundedBox>
          {/* Antenna, slightly off-centre for a bit of character */}
          <mesh position={[0.13, 0.32, -0.04]} rotation-z={-0.2}>
            <cylinderGeometry args={[0.012, 0.012, 0.2, 6]} />
            <Shell color={WORLD.edge} />
          </mesh>
          <mesh position={[0.15, 0.43, -0.04]}>
            <sphereGeometry args={[0.035, 12, 12]} />
            <Glow />
          </mesh>
        </group>
      </group>

      <mesh ref={handL} castShadow>
        <sphereGeometry args={[0.085, 16, 16]} />
        <Shell color={WORLD.bone} />
      </mesh>
      <mesh ref={handR} castShadow>
        <sphereGeometry args={[0.085, 16, 16]} />
        <Shell color={WORLD.bone} />
      </mesh>
    </group>
  )
}
