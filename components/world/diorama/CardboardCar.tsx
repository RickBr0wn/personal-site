import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'
import type { DioramaComponentProps } from './index'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import DioramaBase from './DioramaBase'
import DioramaHeroProp from './DioramaHeroProp'
import { useVisitBlend } from './useVisitBlend'

const CARD = '#d29a5b'
const RED = '#c8402e'
const TYRE = '#33343a'
const YELLOW = '#f0b323'
const WINDOW = '#4db4f0'
const SPRING = '#2f6fd0'

const TABLE_HEIGHT = 0.3
const WHEEL_RADIUS = 0.2
const QUARTER = Math.PI / 2

type Pose = { at: [number, number, number]; turn?: [number, number, number] }
type Part = { name: string; car: Pose; robot: Pose }

// Seen side on: the car faces +x. Every part has a place in both shapes, as in the game:
// the body stands up as the torso, the cabin becomes the head, the springs stretch
// into legs, and the tyres become hands and feet.
const PARTS: Part[] = [
  { name: 'body', car: { at: [0, 0.42, 0] }, robot: { at: [0, 1, 0], turn: [0, 0, QUARTER] } },
  { name: 'cabin', car: { at: [-0.15, 0.72, 0] }, robot: { at: [0, 1.7, 0] } },
  { name: 'spring', car: { at: [-0.4, 0.3, 0.12] }, robot: { at: [-0.17, 0.38, 0] } },
  { name: 'spring', car: { at: [0.4, 0.3, 0.12] }, robot: { at: [0.17, 0.38, 0] } },
  { name: 'wheel', car: { at: [-0.4, WHEEL_RADIUS, 0.33] }, robot: { at: [-0.2, 0.09, 0.08], turn: [-QUARTER, 0, 0] } },
  { name: 'wheel', car: { at: [0.4, WHEEL_RADIUS, 0.33] }, robot: { at: [0.2, 0.09, 0.08], turn: [-QUARTER, 0, 0] } },
  { name: 'wheel', car: { at: [-0.4, WHEEL_RADIUS, -0.33] }, robot: { at: [-0.5, 1, 0.1] } },
  // One hand up, waving hello.
  { name: 'wheel', car: { at: [0.4, WHEEL_RADIUS, -0.33] }, robot: { at: [0.55, 1.5, 0.1] } },
]

function Card({ size, color, position }: { size: [number, number, number]; color: string; position?: [number, number, number] }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshToonMaterial color={color} gradientMap={gradientMap} />
    </mesh>
  )
}

function PartMesh({ name }: { name: string }) {
  if (name === 'body')
    return (
      <>
        {/* Red felt between two slightly larger cardboard layers, so a card edge shows all round. */}
        <Card size={[1.16, 0.38, 0.44]} color={CARD} />
        <Card size={[1.08, 0.3, 0.5]} color={RED} />
      </>
    )
  if (name === 'cabin')
    return (
      <>
        <Card size={[0.52, 0.34, 0.4]} color={CARD} />
        <Card size={[0.46, 0.28, 0.44]} color={RED} />
        <Card size={[0.34, 0.16, 0.48]} color={WINDOW} />
      </>
    )
  if (name === 'spring')
    return (
      <mesh castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.3, 8]} />
        <meshToonMaterial color={SPRING} gradientMap={gradientMap} />
      </mesh>
    )
  return (
    // Cylinders stand upright, so lay them on their side to roll along x.
    <group rotation-x={QUARTER}>
      <mesh castShadow>
        <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.16, 14]} />
        <meshToonMaterial color={TYRE} gradientMap={gradientMap} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.1, 0.1, 0.18, 10]} />
        <meshToonMaterial color={YELLOW} gradientMap={gradientMap} />
      </mesh>
    </group>
  )
}

const ZERO: [number, number, number] = [0, 0, 0]
const lerp3 = (out: THREE.Vector3 | THREE.Euler, a: [number, number, number], b: [number, number, number], t: number) =>
  out.set(THREE.MathUtils.lerp(a[0], b[0], t), THREE.MathUtils.lerp(a[1], b[1], t), THREE.MathUtils.lerp(a[2], b[2], t))

/** A cardboard car on a turntable that unfolds into a robot when the player walks up. */
function Transformer({ id }: { id: string }) {
  const table = useRef<Group>(null)
  const parts = useRef<(Group | null)[]>([])
  const robot = useRef(0)

  useVisitBlend(id, blend => {
    robot.current = blend
    const t = THREE.MathUtils.smoothstep(blend, 0.05, 0.95)
    PARTS.forEach((part, i) => {
      const group = parts.current[i]
      if (!group) return
      lerp3(group.position, part.car.at, part.robot.at, t)
      lerp3(group.rotation, part.car.turn ?? ZERO, part.robot.turn ?? ZERO, t)
    })
  })

  // The turntable turns the car slowly, and settles facing the camera to show off the robot.
  const angle = useRef(0)
  useFrame((_, delta) => {
    angle.current = (angle.current + delta * 0.5 * (1 - robot.current)) % (Math.PI * 2)
    if (!table.current) return
    const back = angle.current > Math.PI ? angle.current - Math.PI * 2 : angle.current
    table.current.rotation.y = back * (1 - robot.current)
  })

  return (
    // Like Nurchi, the car is the game's mascot, so it keeps its colours through the stage re-skin.
    <group ref={table} position-y={TABLE_HEIGHT} userData={{ keepColour: true }}>
      {PARTS.map((part, i) => (
        <group key={i} ref={el => { parts.current[i] = el }}>
          <PartMesh name={part.name} />
        </group>
      ))}
    </group>
  )
}

export default function CardboardCar({ node, characterRef, onWalkTo }: DioramaComponentProps) {
  return (
    <DioramaBase position={node.position}>
      <mesh position-y={TABLE_HEIGHT / 2} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.1, TABLE_HEIGHT, 24]} />
        <meshToonMaterial color={CARD} gradientMap={gradientMap} />
      </mesh>
      <DioramaHeroProp node={node} characterRef={characterRef} onWalkTo={onWalkTo} labelHeight={2.6}>
        <Transformer id={node.id} />
      </DioramaHeroProp>
    </DioramaBase>
  )
}
