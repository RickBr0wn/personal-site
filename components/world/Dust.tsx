import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { dustQueue } from '@/lib/world/feel'

const MAX = 120
const LIFETIME = 0.7

type Particle = { alive: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; size: number }

const _m = new THREE.Matrix4()
const _p = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _s = new THREE.Vector3()

/** Pooled dust puffs: one InstancedMesh, so hundreds of particles cost one draw call. */
export default function Dust() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const pool = useMemo<Particle[]>(
    () => Array.from({ length: MAX }, () => ({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, size: 0 })),
    [],
  )
  const cursor = useRef(0)

  useFrame((_, delta) => {
    const mesh = meshRef.current
    if (!mesh) return
    const dt = Math.min(delta, 1 / 20)

    while (dustQueue.length) {
      const burst = dustQueue.pop()!
      for (let i = 0; i < burst.count; i++) {
        // Ring buffer: when full, the oldest puff is recycled.
        const p = pool[cursor.current]
        cursor.current = (cursor.current + 1) % MAX
        const a = Math.random() * Math.PI * 2
        const v = (0.4 + Math.random()) * burst.power
        p.alive = true
        p.age = 0
        p.x = burst.x + Math.cos(a) * 0.15
        p.z = burst.z + Math.sin(a) * 0.15
        p.y = 0.05
        p.vx = Math.cos(a) * v
        p.vz = Math.sin(a) * v
        p.vy = 0.6 + Math.random() * 0.8 * burst.power
        p.size = 0.08 + Math.random() * 0.1
      }
    }

    for (let i = 0; i < MAX; i++) {
      const p = pool[i]
      if (p.alive) {
        p.age += dt
        if (p.age >= LIFETIME) p.alive = false
      }
      if (!p.alive) {
        _s.setScalar(0)
        _m.compose(_p.set(0, -10, 0), _q, _s)
        mesh.setMatrixAt(i, _m)
        continue
      }
      p.vx *= 1 - 4 * dt
      p.vz *= 1 - 4 * dt
      p.vy -= 1.5 * dt
      p.x += p.vx * dt
      p.y = Math.max(0.02, p.y + p.vy * dt)
      p.z += p.vz * dt
      const t = p.age / LIFETIME
      // Grow quickly, then shrink away: reads as a puff without needing per-instance opacity.
      const scale = p.size * Math.sin(Math.PI * Math.min(1, t * 1.3)) * 1.6
      _s.setScalar(Math.max(scale, 0))
      _m.compose(_p.set(p.x, p.y, p.z), _q, _s)
      mesh.setMatrixAt(i, _m)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#9aa38a" transparent opacity={0.55} depthWrite={false} />
    </instancedMesh>
  )
}
