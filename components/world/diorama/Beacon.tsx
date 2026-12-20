import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { VOLT_GLOW } from '@/lib/world/palette'

const BEAM_BASE = 3.2 // starts above the label so it never cuts through the diorama
const BEAM_HEIGHT = 10
const RING_RADIUS = 1.9
const _world = new THREE.Vector3()

/** Ground ring plus a sky beam so each project reads as a level marker from afar. */
export default function Beacon({ active }: { active: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null)
  const pulseRef = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const haloRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime()

    // Fade the beam out as the camera nears it, so a fast camera never flies through a wall of light.
    if (coreRef.current && haloRef.current) {
      coreRef.current.getWorldPosition(_world)
      const dist = Math.hypot(camera.position.x - _world.x, camera.position.z - _world.z)
      const fade = THREE.MathUtils.clamp((dist - 2) / 5, 0, 1)
      ;(coreRef.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * fade
      ;(haloRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 * fade
    }

    if (pulseRef.current) {
      // Ripple outwards from the ring every 1.6 seconds.
      const phase = (t % 1.6) / 1.6
      pulseRef.current.scale.setScalar(1 + phase * 0.5)
      ;(pulseRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * (active ? 0.7 : 0.25)
    }
    if (ringRef.current) {
      ;(ringRef.current.material as THREE.MeshBasicMaterial).opacity = active ? 0.95 : 0.55
    }
  })

  return (
    <group>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[RING_RADIUS - 0.06, RING_RADIUS, 48]} />
        <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent depthWrite={false} />
      </mesh>
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[RING_RADIUS - 0.03, RING_RADIUS, 48]} />
        <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent depthWrite={false} />
      </mesh>
      <mesh ref={coreRef} position={[0, BEAM_BASE + BEAM_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.04, 0.04, BEAM_HEIGHT, 6, 1, true]} />
        <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.7} depthWrite={false} />
      </mesh>
      <mesh ref={haloRef} position={[0, BEAM_BASE + BEAM_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.22, 0.22, BEAM_HEIGHT, 12, 1, true]} />
        <meshBasicMaterial
          color={VOLT_GLOW}
          toneMapped={false}
          transparent
          opacity={0.08}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}
