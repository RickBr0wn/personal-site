import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { WORLD } from '@/lib/world/palette'

const COUNT = 140
const AREA = 40
const HEIGHT = 6

/**
 * Drifting lime motes. Replaces drei's <Sparkles>, whose shader divides by the
 * distance to each point's centre: that gives Infinity at the exact centre,
 * which bloom's HDR blur spread into NaN and blacked out whole frames.
 * PointsMaterial has no such division.
 */
function scatter() {
  const positions = new Float32Array(COUNT * 3)
  const seeds = new Float32Array(COUNT)
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * AREA
    positions[i * 3 + 1] = 0.3 + Math.random() * HEIGHT
    positions[i * 3 + 2] = (Math.random() - 0.5) * AREA
    seeds[i] = Math.random() * 100
  }
  return { positions, seeds }
}

export default function Fireflies() {
  const pointsRef = useRef<THREE.Points>(null)
  // Random layout made once, in a state initialiser: randomness during render is impure.
  const [{ positions, seeds }] = useState(scatter)
  const base = useMemo(() => positions.slice(), [positions])

  useFrame(({ clock }) => {
    const points = pointsRef.current
    if (!points) return
    const t = clock.getElapsedTime()
    const attr = points.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i]
      attr.array[i * 3] = base[i * 3] + Math.sin(t * 0.3 + s) * 0.6
      attr.array[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.5 + s * 1.3) * 0.4
      attr.array[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.25 + s * 0.7) * 0.6
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={WORLD.volt} size={0.09} sizeAttenuation transparent opacity={0.7} depthWrite={false} />
    </points>
  )
}
