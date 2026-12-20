import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { Edges } from '@react-three/drei'
import { WORLD, VOLT_GLOW } from '@/lib/world/palette'

function rand(seed: number) {
  return (((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1
}

const COLORS = [WORLD.scenery, WORLD.sceneryAlt]
const COUNT = 44

// A loose ring of dark slabs around the stage, standing where the old forest was.
const MONOLITHS = Array.from({ length: COUNT }, (_, i) => {
  const angle = (i / COUNT) * Math.PI * 2 + rand(i * 3) * 0.5
  const radius = 22 + rand(i * 7) * 14
  const height = 1.4 + rand(i * 11) * 3.4
  const width = 0.45 + rand(i * 17) * 0.6
  const depth = 0.35 + rand(i * 19) * 0.5
  return {
    position: [Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius] as [number, number, number],
    size: [width, height, depth] as [number, number, number],
    rotY: rand(i * 13) * Math.PI * 2,
    color: COLORS[i % COLORS.length],
    // Roughly one in four carries a glowing cap, so the ring has some rhythm.
    lit: rand(i * 23) > 0.74,
  }
})

export default function Monoliths() {
  return (
    <>
      {MONOLITHS.map(({ position, size, rotY, color, lit }, i) => (
        <group key={i} position={position} rotation={[0, rotY, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={size} />
            <meshToonMaterial color={color} gradientMap={gradientMap} />
            <Edges color={WORLD.edge} />
          </mesh>
          {lit && (
            <mesh position={[0, size[1] / 2 + 0.03, 0]}>
              <boxGeometry args={[size[0] * 1.02, 0.06, size[2] * 1.02]} />
              <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </>
  )
}
