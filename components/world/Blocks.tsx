import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { Edges } from '@react-three/drei'
import { WORLD } from '@/lib/world/palette'

function rand(seed: number) {
  return (((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1
}

const COLORS = [WORLD.scenery, WORLD.sceneryAlt]

// Small tilted cubes half sunk into the floor: stage debris where the rocks were.
const BLOCKS = Array.from({ length: 24 }, (_, i) => {
  const angle = rand(i * 17 + 1) * Math.PI * 2
  const radius = 8 + rand(i * 19 + 3) * 12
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
