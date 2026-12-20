import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'
import type { CollectibleData } from './worldConfig'
import { VOLT_GLOW } from '@/lib/world/palette'
import { addTrauma, emitDust } from '@/lib/world/feel'
import { game } from '@/lib/world/gameState'

const PICKUP_RADIUS = 1.2
const POP_TIME = 0.35

interface CollectibleProps {
  data: CollectibleData
  characterRef: React.RefObject<Group | null>
  onCollect: () => void
}

/** A spinning data chip. Run into it to collect it: it pops, shakes the camera and fires onCollect. */
export default function Collectible({ data, characterRef, onCollect }: CollectibleProps) {
  const groupRef = useRef<Group>(null)
  const materialRef = useRef<THREE.MeshBasicMaterial>(null)
  const pos = useMemo(() => new THREE.Vector3(...data.position), [data.position])
  const popAge = useRef<number | null>(null)
  const seed = useMemo(() => data.position[0] * 1.7 + data.position[2], [data.position])

  useFrame(({ clock }, delta) => {
    const group = groupRef.current
    if (!group || !group.visible) return
    const t = clock.getElapsedTime()

    if (popAge.current === null) {
      group.rotation.y = t * 1.8 + seed
      group.position.y = 1 + Math.sin(t * 2 + seed) * 0.15

      const char = characterRef.current
      if (char && Math.hypot(char.position.x - pos.x, char.position.z - pos.z) < PICKUP_RADIUS) {
        popAge.current = 0
        game.collect(data.id)
        addTrauma(0.2)
        emitDust(pos.x, pos.z, 10, 1.4)
        onCollect()
      }
      return
    }

    // Pop: swell and fade out, then hide for good.
    popAge.current += delta
    const k = Math.min(popAge.current / POP_TIME, 1)
    group.scale.setScalar(1 + k * 1.6)
    group.rotation.y += delta * 20
    if (materialRef.current) materialRef.current.opacity = 1 - k
    if (k >= 1) group.visible = false
  })

  return (
    <group ref={groupRef} position={[pos.x, 1, pos.z]}>
      <mesh>
        <octahedronGeometry args={[0.28, 0]} />
        <meshBasicMaterial ref={materialRef} color={VOLT_GLOW} toneMapped={false} transparent />
      </mesh>
    </group>
  )
}
