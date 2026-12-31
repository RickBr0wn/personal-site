import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group, Mesh } from 'three'
import type { DioramaComponentProps } from './index'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import DioramaBase from './DioramaBase'
import DioramaHeroProp from './DioramaHeroProp'
import { useVisitBlend } from './useVisitBlend'

const WOOD = '#8a6a48'
const IRON = '#4a4640'
const CUP = '#f4eee6'

// Fluente's own colours: coral is you, saffron is whoever you are talking to.
const INK = '#121014'
const SPEAKERS = [
  { x: -0.58, y: 1.62, tail: -0.22, color: '#f5c04a' },
  { x: 0.58, y: 1.38, tail: 0.22, color: '#ff6b4a' },
]

const WAVE_BARS = 6
const QUIET = 0.05
/** Seconds each side talks before the other one answers. */
const TURN = 1.6

/** Walk up and a conversation starts: two speech bubbles pop up and take turns to talk. */
function Conversation({ id }: { id: string }) {
  const bubbles = useRef<(Group | null)[]>([])
  const bars = useRef<(Mesh | null)[]>([])
  const open = useRef(0)

  useVisitBlend(id, blend => {
    open.current = blend
    bubbles.current.forEach((bubble, i) => {
      if (!bubble) return
      // The second bubble answers the first, so it arrives a little later.
      const size = THREE.MathUtils.smoothstep(blend, i * 0.35, 0.6 + i * 0.35)
      bubble.visible = size > 0.01
      bubble.scale.setScalar(Math.max(size, 0.01))
    })
  })

  useFrame(({ clock }) => {
    if (open.current < 0.01) return
    const t = clock.getElapsedTime()
    const talking = Math.floor(t / TURN) % 2
    // Loud in the middle of a turn, silent at both ends.
    const loudness = Math.sin(((t % TURN) / TURN) * Math.PI)
    bars.current.forEach((bar, i) => {
      if (!bar) return
      const speaks = Math.floor(i / WAVE_BARS) === talking
      bar.scale.y = speaks ? QUIET + 0.26 * loudness * Math.abs(Math.sin(t * 9 + i * 1.7)) : QUIET
    })
  })

  return (
    <group userData={{ keepColour: true }}>
      {SPEAKERS.map(({ x, y, tail, color }, s) => (
        <group key={s} ref={el => { bubbles.current[s] = el }} position={[x, y, 0]} visible={false}>
          <mesh castShadow>
            <boxGeometry args={[0.98, 0.5, 0.1]} />
            <meshBasicMaterial color={color} />
          </mesh>
          {/* The tail: a cone pointing down at the speaker's stool. */}
          <mesh position={[tail, -0.32, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.1, 0.2, 4]} />
            <meshBasicMaterial color={color} />
          </mesh>
          {/* The sound wave. Bars are one unit tall, so their height is simply their scale. */}
          {Array.from({ length: WAVE_BARS }, (_, b) => (
            <mesh key={b} ref={el => { bars.current[s * WAVE_BARS + b] = el }} position={[(b - (WAVE_BARS - 1) / 2) * 0.13, 0, 0.06]} scale-y={QUIET}>
              <planeGeometry args={[0.06, 1]} />
              <meshBasicMaterial color={INK} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Table() {
  return (
    <>
      <mesh position-y={0.72} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.6, 0.06, 20]} />
        <meshToonMaterial color={WOOD} gradientMap={gradientMap} />
      </mesh>
      <mesh position-y={0.36} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.7, 8]} />
        <meshToonMaterial color={IRON} gradientMap={gradientMap} />
      </mesh>
      <mesh position-y={0.03} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.36, 0.06, 16]} />
        <meshToonMaterial color={IRON} gradientMap={gradientMap} />
      </mesh>
      {[-1, 1].map(side => (
        <group key={side}>
          <mesh position={[side * 0.26, 0.81, 0.12]} castShadow>
            <cylinderGeometry args={[0.09, 0.06, 0.12, 12]} />
            <meshToonMaterial color={CUP} gradientMap={gradientMap} />
          </mesh>
          {/* Stool */}
          <mesh position={[side * 1.02, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.07, 16]} />
            <meshToonMaterial color={WOOD} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[side * 1.02, 0.21, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.2, 0.42, 8]} />
            <meshToonMaterial color={IRON} gradientMap={gradientMap} />
          </mesh>
        </group>
      ))}
    </>
  )
}

export default function CafeTable({ node, characterRef, onWalkTo }: DioramaComponentProps) {
  return (
    <DioramaBase position={node.position}>
      <Table />
      <DioramaHeroProp node={node} characterRef={characterRef} onWalkTo={onWalkTo} labelHeight={2.3}>
        <Conversation id={node.id} />
      </DioramaHeroProp>
    </DioramaBase>
  )
}
