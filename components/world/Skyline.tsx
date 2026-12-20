import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { WORLD, VOLT_GLOW } from '@/lib/world/palette'

function rand(seed: number) {
  return (((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1
}

const COLORS = [WORLD.silhouette, WORLD.scenery]
const COUNT = 30

// Far-off blocks that sink into the fog, giving the stage a horizon.
const BLOCKS = Array.from({ length: COUNT }, (_, i) => {
  const angle = (i / COUNT) * Math.PI * 2 + rand(i * 5) * 0.3
  const radius = 36 + rand(i * 9) * 12
  const height = 4 + rand(i * 17) * 10
  const width = 3 + rand(i * 13) * 5
  const depth = 3 + rand(i * 21) * 4
  return {
    position: [Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius] as [number, number, number],
    size: [width, height, depth] as [number, number, number],
    // Face the stage, so the roof line reads as a clean edge.
    rotY: -angle + Math.PI / 2,
    color: COLORS[i % COLORS.length],
    lit: rand(i * 29) > 0.6,
  }
})

export default function Skyline() {
  return (
    <>
      {BLOCKS.map(({ position, size, rotY, color, lit }, i) => (
        <group key={i} position={position} rotation={[0, rotY, 0]}>
          <mesh receiveShadow>
            <boxGeometry args={size} />
            <meshToonMaterial color={color} gradientMap={gradientMap} />
          </mesh>
          {lit && (
            <mesh position={[0, size[1] / 2 + 0.05, 0]}>
              <boxGeometry args={[size[0], 0.1, size[2]]} />
              <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.5} />
            </mesh>
          )}
        </group>
      ))}
    </>
  )
}
