import { useRef } from 'react'
import * as THREE from 'three'
import type { DioramaComponentProps } from './index'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import DioramaBase from './DioramaBase'
import DioramaHeroProp from './DioramaHeroProp'
import { useVisitBlend } from './useVisitBlend'

const WALL_COLOR = '#5a5348'
const SHELF_COLOR = '#a07848'
const SHELF_HEIGHTS = [0.4, 0.85, 1.3]
const SHELF_Z = -0.85
const THING_SIZE = 0.24

type Kind = 'tin' | 'ball' | 'box'
const KINDS: Kind[] = ['tin', 'ball', 'box']
const COLORS: Record<Kind, string> = { tin: '#c9b89a', ball: '#e0d4bc', box: '#8a7a60' }

type Thing = { kind: Kind; mess: [number, number, number]; turn: [number, number, number]; tidy: [number, number, number] }

/** Where things lie before anyone tidies up: x, z and how far they've been knocked over. */
const MESS: [number, number, number][] = [
  [-0.7, 0.5, 1.4], [0.2, 0.9, 0.3], [0.8, 0.1, 1.2],
  [-0.2, 0.2, 0.8], [0.55, 0.65, 1.6], [-0.95, 0, 0.4],
  [0.15, -0.3, 1.1], [-0.4, 0.95, 0.6], [0.95, 0.75, 0.9],
]

// Dealt out one kind at a time, so the mess is mixed but each shelf ends up with one kind.
const THINGS: Thing[] = MESS.map(([x, z, tilt], i) => {
  const shelf = i % KINDS.length
  const place = Math.floor(i / KINDS.length)
  return {
    kind: KINDS[shelf],
    mess: [x, THING_SIZE / 2, z],
    turn: [tilt, i * 1.3, tilt * 0.5],
    tidy: [(place - 1) * 0.55, SHELF_HEIGHTS[shelf] + 0.03 + THING_SIZE / 2, SHELF_Z],
  }
})

function Shape({ kind }: { kind: Kind }) {
  if (kind === 'tin') return <cylinderGeometry args={[THING_SIZE * 0.4, THING_SIZE * 0.4, THING_SIZE, 10]} />
  if (kind === 'ball') return <icosahedronGeometry args={[THING_SIZE / 2, 1]} />
  return <boxGeometry args={[THING_SIZE, THING_SIZE, THING_SIZE]} />
}

function Room() {
  return (
    <>
      <mesh position={[0, 0.85, -1.08]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 1.7, 0.08]} />
        <meshToonMaterial color={WALL_COLOR} gradientMap={gradientMap} />
      </mesh>
      <mesh position={[-1.08, 0.85, -0.55]} castShadow receiveShadow>
        <boxGeometry args={[0.08, 1.7, 1]} />
        <meshToonMaterial color={WALL_COLOR} gradientMap={gradientMap} />
      </mesh>
      {SHELF_HEIGHTS.map(y => (
        <mesh key={y} position={[0, y, SHELF_Z]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 0.06, 0.36]} />
          <meshToonMaterial color={SHELF_COLOR} gradientMap={gradientMap} />
        </mesh>
      ))}
    </>
  )
}

/** Things strewn over the floor, which hop onto their shelves when the player walks up. */
function Things({ id }: { id: string }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])

  useVisitBlend(id, blend => {
    THINGS.forEach(({ mess, turn, tidy }, i) => {
      const mesh = refs.current[i]
      if (!mesh) return
      // Each thing sets off slightly after the last.
      const start = (i / THINGS.length) * 0.5
      const t = THREE.MathUtils.smoothstep(blend, start, start + 0.5)
      mesh.position.set(
        THREE.MathUtils.lerp(mess[0], tidy[0], t),
        THREE.MathUtils.lerp(mess[1], tidy[1], t) + Math.sin(t * Math.PI) * 0.5,
        THREE.MathUtils.lerp(mess[2], tidy[2], t),
      )
      mesh.rotation.set(turn[0] * (1 - t), turn[1] * (1 - t), turn[2] * (1 - t))
    })
  })

  return (
    <>
      {THINGS.map(({ kind }, i) => (
        <mesh key={i} ref={el => { refs.current[i] = el }} castShadow>
          <Shape kind={kind} />
          <meshToonMaterial color={COLORS[kind]} gradientMap={gradientMap} />
        </mesh>
      ))}
    </>
  )
}

export default function MessyRoom({ node, characterRef, onWalkTo }: DioramaComponentProps) {
  return (
    <DioramaBase position={node.position}>
      <Room />
      <DioramaHeroProp node={node} characterRef={characterRef} onWalkTo={onWalkTo} labelHeight={2.1}>
        <Things id={node.id} />
      </DioramaHeroProp>
    </DioramaBase>
  )
}
