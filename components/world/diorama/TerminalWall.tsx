import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Mesh, MeshBasicMaterial } from 'three'
import type { DioramaComponentProps } from './index'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import DioramaBase from './DioramaBase'
import DioramaHeroProp from './DioramaHeroProp'
import { useVisitBlend } from './useVisitBlend'

const FRAME = '#4a4640'
const DESK = '#6a5a48'

// Devtop's own status colours.
const SCREEN = '#0f1518'
const RUNNING = new THREE.Color('#6fd8a0')
const WAITING = new THREE.Color('#ecc65c')
const IDLE = new THREE.Color('#5b6770')

const PANE_WIDTH = 0.94
const PANE_HEIGHT = 0.62
/** Left to right, top to bottom. One agent is waiting for its owner. */
const PANES = [
  { x: -0.5, y: 1.62, rest: IDLE },
  { x: 0.5, y: 1.62, rest: WAITING },
  { x: -0.5, y: 0.94, rest: IDLE },
  { x: 0.5, y: 0.94, rest: IDLE },
]

const BARS = 5
const BAR_FLAT = 0.03
const BAR_MAX = 0.36

/**
 * Four agents in four terminal panes. At rest nothing moves except the amber dot
 * of the one that needs an answer. Walk up and it gets one: every dot turns
 * green and the activity graphs start to jump.
 */
function Panes({ id }: { id: string }) {
  const dots = useRef<(Mesh | null)[]>([])
  const bars = useRef<(Mesh | null)[]>([])
  const running = useRef(0)

  useVisitBlend(id, blend => { running.current = blend })

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    dots.current.forEach((dot, i) => {
      if (!dot) return
      const { rest } = PANES[i]
      ;(dot.material as MeshBasicMaterial).color.copy(rest).lerp(RUNNING, running.current)
      dot.visible = rest !== WAITING || running.current > 0.1 || t % 1 < 0.6
    })
    bars.current.forEach((bar, i) => {
      if (!bar) return
      // Two waves of different speeds, so the graphs never look like a loop.
      const wave = 0.5 + 0.3 * Math.sin(t * 3.1 + i * 1.9) + 0.2 * Math.sin(t * 5.3 + i * 4.1)
      const height = THREE.MathUtils.lerp(BAR_FLAT, BAR_MAX * Math.max(wave, 0.1), running.current)
      bar.scale.y = height
      bar.position.y = -0.24 + height / 2
    })
  })

  return (
    // The status colours are the point here, so they skip the stage re-skin.
    <group userData={{ keepColour: true }}>
      {PANES.map(({ x, y, rest }, p) => (
        <group key={p} position={[x, y, 0.07]}>
          <mesh>
            <planeGeometry args={[PANE_WIDTH, PANE_HEIGHT]} />
            <meshBasicMaterial color={SCREEN} />
          </mesh>
          <mesh ref={el => { dots.current[p] = el }} position={[-0.36, 0.2, 0.01]}>
            <circleGeometry args={[0.05, 14]} />
            <meshBasicMaterial color={rest} />
          </mesh>
          {/* The project's name, too small to read from here. */}
          <mesh position={[-0.05, 0.2, 0.01]}>
            <planeGeometry args={[0.42, 0.05]} />
            <meshBasicMaterial color="#e6edf0" />
          </mesh>
          {/* The graph. Bars are one unit tall, so their height is simply their scale. */}
          {Array.from({ length: BARS }, (_, b) => (
            <mesh key={b} ref={el => { bars.current[p * BARS + b] = el }} position={[(b - 2) * 0.17, -0.24, 0.01]} scale-y={BAR_FLAT}>
              <planeGeometry args={[0.11, 1]} />
              <meshBasicMaterial color={RUNNING} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Desk() {
  return (
    <>
      <mesh position={[0, 1.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.08, 1.44, 0.12]} />
        <meshToonMaterial color={FRAME} gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0, 0.25, 0.15]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.5, 0.9]} />
        <meshToonMaterial color={DESK} gradientMap={gradientMap} />
      </mesh>
      {/* Keyboard */}
      <mesh position={[0, 0.54, 0.38]} rotation-x={0.1} castShadow>
        <boxGeometry args={[0.8, 0.05, 0.26]} />
        <meshToonMaterial color={FRAME} gradientMap={gradientMap} />
      </mesh>
    </>
  )
}

export default function TerminalWall({ node, characterRef, onWalkTo }: DioramaComponentProps) {
  return (
    <DioramaBase position={node.position}>
      <Desk />
      <DioramaHeroProp node={node} characterRef={characterRef} onWalkTo={onWalkTo} labelHeight={2.45}>
        <Panes id={node.id} />
      </DioramaHeroProp>
    </DioramaBase>
  )
}
