import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { VOLT_GLOW } from '@/lib/world/palette'

const BEAM_BASE = 3.2 // starts above the label so it never cuts through the diorama
const BEAM_HEIGHT = 10
const RING_RADIUS = 1.9
// Once explored, the beam retracts to this share of its height: still a marker, no longer a call.
const STUB = 0.12
const RETRACT_SECONDS = 1.4
// Calm off-white below the bloom threshold, so a cleared beacon stops glowing.
const CLEARED = new THREE.Color(0.85, 0.85, 0.82)
const LIVE = new THREE.Color(...VOLT_GLOW)
const _world = new THREE.Vector3()
const _colour = new THREE.Color()

/**
 * Ground ring plus a sky beam so each project reads as a level marker from afar.
 * When the project is explored the beam retracts and recolours, but only after the
 * player has left and the beam is in view, so the change is actually seen.
 */
export default function Beacon({ active, explored }: { active: boolean; explored: boolean }) {
  // 0 = live beam, 1 = retracted. Null until the first frame, so progress saved from an
  // earlier visit starts retracted rather than replaying the animation.
  const retract = useRef<number | null>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const pulseRef = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const haloRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock, camera }, dt) => {
    const t = clock.getElapsedTime()
    if (retract.current === null) retract.current = explored ? 1 : 0

    // Fade the beam out as the camera nears it, so a fast camera never flies through a wall of light.
    let fade = 1
    if (coreRef.current) {
      coreRef.current.getWorldPosition(_world)
      const dist = Math.hypot(camera.position.x - _world.x, camera.position.z - _world.z)
      fade = THREE.MathUtils.clamp((dist - 2) / 5, 0, 1)
    }

    if (explored && retract.current < 1 && !active && fade > 0.6) {
      retract.current = Math.min(1, retract.current + dt / RETRACT_SECONDS)
    }
    const e = THREE.MathUtils.smoothstep(retract.current, 0, 1)
    _colour.copy(LIVE).lerp(CLEARED, e)

    // Shrink the beam down onto its base, keeping the bottom where it was.
    const height = BEAM_HEIGHT * THREE.MathUtils.lerp(1, STUB, e)
    for (const ref of [coreRef, haloRef]) {
      if (!ref.current) continue
      ref.current.scale.y = height / BEAM_HEIGHT
      ref.current.position.y = BEAM_BASE + height / 2
      ;(ref.current.material as THREE.MeshBasicMaterial).color.copy(_colour)
    }
    if (coreRef.current) (coreRef.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * fade
    if (haloRef.current) (haloRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 * fade

    if (pulseRef.current) {
      // Ripple outwards from the ring every 1.6 seconds, settling to stillness once explored.
      const phase = (t % 1.6) / 1.6
      const mat = pulseRef.current.material as THREE.MeshBasicMaterial
      pulseRef.current.scale.setScalar(1 + phase * 0.5)
      mat.opacity = (1 - phase) * (active ? 0.7 : 0.25) * (1 - e)
      mat.color.copy(_colour)
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = active ? 0.95 : 0.55
      mat.color.copy(_colour)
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
