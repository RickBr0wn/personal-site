import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { VOLT_GLOW } from '@/lib/world/palette'
import { beaconAnchors } from '@/lib/world/finale'

const BEAM_BASE = 3.2 // starts above the label so it never cuts through the diorama
const BEAM_HEIGHT = 10
const RING_RADIUS = 1.9
const RISE_SECONDS = 1.1
const BURST_SECONDS = 0.9
const _world = new THREE.Vector3()
// Where the finale's converging line leaves the beam: low enough to stay in frame.
const ANCHOR_HEIGHT = BEAM_BASE + 2.5

/**
 * Ground ring plus a sky beam. The beam starts off and shoots up, with a burst on the
 * ring, the first time the player reaches the project; after that it stays lit. So the
 * world gets brighter as it is explored.
 */
export default function Beacon({ id, active, explored }: { id: string; active: boolean; explored: boolean }) {
  // 0 = no beam, 1 = full beam. Null until the first frame, so progress saved from an
  // earlier visit starts lit rather than replaying the animation.
  const rise = useRef<number | null>(null)
  // Seconds since the beam ignited, while the burst plays; null otherwise.
  const burst = useRef<number | null>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const pulseRef = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const haloRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock, camera }, dt) => {
    const t = clock.getElapsedTime()
    if (rise.current === null) rise.current = explored ? 1 : 0
    if (ringRef.current) {
      const anchor = beaconAnchors.get(id) ?? new THREE.Vector3()
      ringRef.current.getWorldPosition(anchor)
      anchor.y += ANCHOR_HEIGHT
      beaconAnchors.set(id, anchor)
    }
    if (explored && rise.current < 1) {
      if (rise.current === 0) burst.current = 0
      rise.current = Math.min(1, rise.current + dt / RISE_SECONDS)
    }

    // Fade the beam out as the camera nears it, so a fast camera never flies through a wall of light.
    let fade = 1
    if (coreRef.current) {
      coreRef.current.getWorldPosition(_world)
      const dist = Math.hypot(camera.position.x - _world.x, camera.position.z - _world.z)
      fade = THREE.MathUtils.clamp((dist - 2) / 5, 0, 1)
    }

    // Ease out, so the beam shoots up and settles. It grows upwards from its base.
    const e = 1 - (1 - rise.current) ** 3
    const height = BEAM_HEIGHT * e
    for (const ref of [coreRef, haloRef]) {
      if (!ref.current) continue
      ref.current.visible = e > 0
      ref.current.scale.y = Math.max(height, 0.001) / BEAM_HEIGHT
      ref.current.position.y = BEAM_BASE + height / 2
    }
    if (coreRef.current) (coreRef.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * fade
    if (haloRef.current) (haloRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 * fade

    if (pulseRef.current) {
      const mat = pulseRef.current.material as THREE.MeshBasicMaterial
      if (burst.current !== null) {
        // One wide burst outwards as the beam ignites.
        burst.current += dt
        const b = Math.min(1, burst.current / BURST_SECONDS)
        pulseRef.current.scale.setScalar(1 + b * 1.4)
        mat.opacity = (1 - b) * 0.95
        if (b === 1) burst.current = null
      } else {
        // Ripple outwards from the ring every 1.6 seconds.
        const phase = (t % 1.6) / 1.6
        pulseRef.current.scale.setScalar(1 + phase * 0.5)
        mat.opacity = (1 - phase) * (active ? 0.7 : 0.25)
      }
    }
    if (ringRef.current) {
      // Unlit rings sit dimmer, so a lit project reads as done from across the world.
      ;(ringRef.current.material as THREE.MeshBasicMaterial).opacity = active ? 0.95 : explored ? 0.55 : 0.35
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
