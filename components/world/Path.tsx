import { WORLD_NODES } from './worldConfig'
import { VOLT_GLOW } from '@/lib/world/palette'

const LINE_WIDTH = 0.035
const LINE_GAP = 0.7
const START_OFFSET = 1.5 // keep the spawn area clear

// Each path is two thin glowing rails, like a runway leading to a level.
export default function Path() {
  return (
    <>
      {WORLD_NODES.map(node => {
        const [x, , z] = node.position
        const fullLength = Math.sqrt(x * x + z * z)
        const length = fullLength - START_OFFSET - 2
        const angle = Math.atan2(x, z)
        const mid = START_OFFSET + length / 2
        const ux = x / fullLength
        const uz = z / fullLength
        return (
          <group key={node.id} position={[ux * mid, 0.02, uz * mid]} rotation={[0, angle, 0]}>
            {[-LINE_GAP / 2, LINE_GAP / 2].map(offset => (
              <mesh key={offset} position={[offset, 0, 0]}>
                <boxGeometry args={[LINE_WIDTH, 0.01, length]} />
                <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.22} />
              </mesh>
            ))}
          </group>
        )
      })}
    </>
  )
}
