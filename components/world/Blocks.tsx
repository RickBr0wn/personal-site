import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { Edges } from '@react-three/drei'
import { WORLD } from '@/lib/world/palette'
import { DISTRICTS, FENCE_HALF, PLOTS_PER_DISTRICT, distanceToRoad, plotPosition } from '@/lib/world/districts'

function rand(seed: number) {
  return (((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1
}

const COLORS = [WORLD.scenery, WORLD.sceneryAlt]

const ALL_PLOTS = DISTRICTS.flatMap(d => Array.from({ length: PLOTS_PER_DISTRICT }, (_, i) => plotPosition(d.id, i)))

// Small tilted cubes half sunk into the floor: stage debris where the rocks were.
const BLOCKS = Array.from({ length: 70 }, (_, i) => {
  const angle = rand(i * 17 + 1) * Math.PI * 2
  const radius = 8 + rand(i * 19 + 3) * 28
  const size = 0.25 + rand(i * 23) * 0.5
  return {
    position: [Math.cos(angle) * radius, size * 0.3, Math.sin(angle) * radius] as [number, number, number],
    size,
    rotation: [
      (rand(i * 37) - 0.5) * 0.7,
      rand(i * 41) * Math.PI * 2,
      (rand(i * 43) - 0.5) * 0.7,
    ] as [number, number, number],
    color: COLORS[i % COLORS.length],
  }
}).filter(({ position: [x, , z] }) => {
  // They aren't solid, so keep them off the roads and out of anything the player walks up to.
  const inside = Math.max(Math.abs(x), Math.abs(z)) < FENCE_HALF - 1
  return inside && distanceToRoad(x, z) > 1.6 && ALL_PLOTS.every(([px, , pz]) => Math.hypot(x - px, z - pz) > 3.2)
})

export default function Blocks() {
  return (
    <>
      {BLOCKS.map((block, i) => (
        <mesh key={i} position={block.position} rotation={block.rotation} castShadow receiveShadow>
          <boxGeometry args={[block.size, block.size, block.size]} />
          <meshToonMaterial color={block.color} gradientMap={gradientMap} />
          <Edges color={WORLD.edge} />
        </mesh>
      ))}
    </>
  )
}
