import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import type { Group } from 'three'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { WORLD, VOLT_GLOW } from '@/lib/world/palette'
import { MONUMENT_POSITION } from './worldConfig'
import { finaleFx } from '@/lib/world/finale'

export const CORE_HEIGHT = 5

// Stepped plinth, widest at the bottom; y is each step's base.
const STEPS = [
  { size: 2.6, height: 0.3, y: 0 },
  { size: 1.9, height: 0.3, y: 0.3 },
  { size: 1.2, height: 0.5, y: 0.6 },
]

/**
 * The stage's centrepiece: a stepped plinth with a slowly turning wireframe
 * polyhedron hovering above it. Replaces the big landmark tree.
 */
export default function Monument() {
  const core = useRef<Group>(null)

  useFrame(({ clock }, delta) => {
    if (!core.current) return
    // The finale spins the core up to a blur and swells it.
    const boost = 1 + finaleFx.spin * 30
    core.current.rotation.y += delta * 0.25 * boost
    core.current.rotation.x += delta * 0.1 * boost
    core.current.scale.setScalar(1 + finaleFx.spin * 0.35)
    core.current.position.y = CORE_HEIGHT + Math.sin(clock.getElapsedTime() * 0.8) * 0.25
  })

  return (
    <group position={MONUMENT_POSITION}>
      {STEPS.map(({ size, height, y }, i) => (
        <mesh key={i} position={[0, y + height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[size, height, size]} />
          <meshToonMaterial color={i % 2 ? WORLD.platformStep : WORLD.platform} gradientMap={gradientMap} />
          <Edges color={WORLD.edge} />
        </mesh>
      ))}
      {/* Glow seam on the top step */}
      <mesh position={[0, 1.11, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.3, 0.36, 32]} />
        <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} />
      </mesh>

      <group ref={core} position-y={CORE_HEIGHT}>
        <mesh castShadow>
          <icosahedronGeometry args={[1.1, 0]} />
          <meshToonMaterial color={WORLD.sceneryAlt} gradientMap={gradientMap} />
        </mesh>
        <mesh scale={1.45}>
          <icosahedronGeometry args={[1.1, 0]} />
          <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} wireframe transparent opacity={0.6} />
        </mesh>
      </group>
    </group>
  )
}
