import { WORLD_NODES, districtNodes } from './worldConfig'
import { VOLT_GLOW } from '@/lib/world/palette'
import {
  DISTRICTS,
  PLOTS_PER_DISTRICT,
  ROAD_START,
  getDistrict,
  plotPosition,
  plotSpot,
  toWorld,
} from '@/lib/world/districts'

const LINE_WIDTH = 0.035
const MAIN_GAP = 1.5
const BRANCH_GAP = 0.7
const PLOT_CLEARANCE = 2.1 // stop at the project's ground ring

type Point = [number, number]

/** Two thin glowing rails between two points, like a runway. */
function Rails({ from, to, gap, opacity }: { from: Point; to: Point; gap: number; opacity: number }) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  return (
    <group position={[(from[0] + to[0]) / 2, 0.02, (from[1] + to[1]) / 2]} rotation={[0, Math.atan2(dx, dz), 0]}>
      {[-gap / 2, gap / 2].map(offset => (
        <mesh key={offset} position={[offset, 0, 0]}>
          <boxGeometry args={[LINE_WIDTH, 0.01, Math.hypot(dx, dz)]} />
          <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={opacity} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * One main road into each district, as long as its furthest project, with a
 * branch to each project. Free plots get a faint outline: room to grow.
 */
export default function Roads() {
  return (
    <>
      {DISTRICTS.map(d => {
        const nodes = districtNodes(d.id)
        if (nodes.length === 0) return null
        const end = Math.max(...nodes.map(n => plotSpot(n.plot).along))
        return <Rails key={d.id} from={toWorld(d, ROAD_START)} to={toWorld(d, end)} gap={MAIN_GAP} opacity={0.4} />
      })}
      {WORLD_NODES.map(node => {
        const d = getDistrict(node.district)
        const { along, side } = plotSpot(node.plot)
        const sign = Math.sign(side)
        return (
          <Rails
            key={node.id}
            from={toWorld(d, along, (sign * MAIN_GAP) / 2)}
            to={toWorld(d, along, side - sign * PLOT_CLEARANCE)}
            gap={BRANCH_GAP}
            opacity={0.22}
          />
        )
      })}
      {DISTRICTS.flatMap(d => {
        const used = districtNodes(d.id).length
        return Array.from({ length: PLOTS_PER_DISTRICT - used }, (_, i) => {
          const [x, , z] = plotPosition(d.id, used + i)
          return (
            <mesh key={`${d.id}-${i}`} position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
              {/* Four segments make the ring a square. */}
              <ringGeometry args={[1.95, 2, 4]} />
              <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.05} depthWrite={false} />
            </mesh>
          )
        })
      })}
    </>
  )
}
