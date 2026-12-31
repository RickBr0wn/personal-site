import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { WORLD, VOLT_GLOW } from '@/lib/world/palette'
import { FENCE_HALF } from '@/lib/world/districts'

const POST_COLOR = WORLD.sceneryAlt

const POST_SPACING = 2
const POST_HEIGHT = 1.1
const RAIL_LOW = 0.38
const RAIL_HIGH = 0.74
const RAIL_THICKNESS = 0.07

type Segment = {
  postPositions: [number, number, number][]
  railPositions: [number, number, number][]
  railRotY: number
  railLength: number
}

function buildSide(
  axis: 'x' | 'z',
  fixedVal: number,
  from: number,
  to: number
): Segment {
  const postPositions: [number, number, number][] = []
  const railPositions: [number, number, number][] = []
  const count = Math.round((to - from) / POST_SPACING)
  for (let i = 0; i <= count; i++) {
    const t = from + i * POST_SPACING
    postPositions.push(
      axis === 'x' ? [t, 0, fixedVal] : [fixedVal, 0, t]
    )
  }
  for (let i = 0; i < count; i++) {
    const mid = from + (i + 0.5) * POST_SPACING
    railPositions.push(
      axis === 'x' ? [mid, 0, fixedVal] : [fixedVal, 0, mid]
    )
  }
  return {
    postPositions,
    railPositions,
    railRotY: axis === 'z' ? Math.PI / 2 : 0,
    railLength: POST_SPACING,
  }
}

const SIDES: Segment[] = [
  buildSide('x', -FENCE_HALF, -FENCE_HALF, FENCE_HALF),
  buildSide('x',  FENCE_HALF, -FENCE_HALF, FENCE_HALF),
  buildSide('z', -FENCE_HALF, -FENCE_HALF, FENCE_HALF),
  buildSide('z',  FENCE_HALF, -FENCE_HALF, FENCE_HALF),
]

export default function Fence() {
  return (
    <>
      {SIDES.flatMap((side, si) => [
        ...side.postPositions.map((pos, pi) => (
          <group key={`p-${si}-${pi}`} position={[pos[0], 0, pos[2]]}>
            <mesh position-y={POST_HEIGHT / 2} castShadow receiveShadow>
              <boxGeometry args={[0.14, POST_HEIGHT, 0.14]} />
              <meshToonMaterial color={POST_COLOR} gradientMap={gradientMap} />
            </mesh>
            {/* Glowing cap */}
            <mesh position-y={POST_HEIGHT + 0.03}>
              <boxGeometry args={[0.16, 0.06, 0.16]} />
              <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} />
            </mesh>
          </group>
        )),
        ...side.railPositions.flatMap((pos, ri) => [
          <mesh
            key={`rl-${si}-${ri}`}
            position={[pos[0], RAIL_LOW, pos[2]]}
            rotation={[0, side.railRotY, 0]}
            castShadow
          >
            <boxGeometry args={[side.railLength, RAIL_THICKNESS, RAIL_THICKNESS]} />
            <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.35} />
          </mesh>,
          <mesh
            key={`rh-${si}-${ri}`}
            position={[pos[0], RAIL_HIGH, pos[2]]}
            rotation={[0, side.railRotY, 0]}
            castShadow
          >
            <boxGeometry args={[side.railLength, RAIL_THICKNESS, RAIL_THICKNESS]} />
            <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.35} />
          </mesh>,
        ]),
      ])}
    </>
  )
}
