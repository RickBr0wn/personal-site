import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { VOLT_GLOW } from '@/lib/world/palette'
import { addTrauma, feel } from '@/lib/world/feel'
import { beaconAnchors, finaleFx } from '@/lib/world/finale'
import { game } from '@/lib/world/gameState'
import { CORE_HEIGHT } from './Monument'
import { MONUMENT_POSITION, WORLD_NODES } from './worldConfig'

// Timeline, in seconds from the run being completed.
const LINES_END = 1.4
const SPIN_END = 2.6
const BURST_SECONDS = 1.3
const CARD_AT = 4

const CORE = new THREE.Vector3(MONUMENT_POSITION[0], CORE_HEIGHT, MONUMENT_POSITION[2])
const UP = new THREE.Vector3(0, 1, 0)
const _dir = new THREE.Vector3()

/**
 * End of run: a line of light grows from every project's beam to the monument, the
 * monument spins up, then bursts, and the end card follows. The lines stay afterwards.
 */
export default function Finale() {
  const lines = useRef<(THREE.Mesh | null)[]>([])
  const burstRef = useRef<THREE.Mesh>(null)
  const startedAt = useRef<number | null>(null)
  const burstFired = useRef(false)

  useFrame(({ clock }) => {
    const { phase } = game.get()
    if (phase === 'playing') {
      startedAt.current = null
      burstFired.current = false
      finaleFx.spin = 0
      for (const line of lines.current) if (line) line.visible = false
      if (burstRef.current) burstRef.current.visible = false
      return
    }
    if (startedAt.current === null) startedAt.current = clock.getElapsedTime()
    const t = clock.getElapsedTime() - startedAt.current

    if (phase === 'finale' || phase === 'ended') {
      // No bot can catch the player mid-ceremony or behind the end card.
      feel.invulnerable = Math.max(feel.invulnerable, 0.5)
    }
    if (phase === 'finale') feel.focus = { x: CORE.x, z: CORE.z, y: CORE.y, wide: true }

    // Lines grow from each beam to the monument core.
    const grow = THREE.MathUtils.smootherstep(t / LINES_END, 0, 1)
    WORLD_NODES.forEach((node, i) => {
      const line = lines.current[i]
      const from = beaconAnchors.get(node.id)
      if (!line || !from) return
      _dir.subVectors(CORE, from)
      const length = _dir.length() * grow
      _dir.normalize()
      line.visible = grow > 0
      line.quaternion.setFromUnitVectors(UP, _dir)
      line.scale.set(1, Math.max(length, 0.001), 1)
      line.position.copy(from).addScaledVector(_dir, length / 2)
    })

    // Spin up, then ease back down after the burst.
    if (t < SPIN_END) finaleFx.spin = THREE.MathUtils.smoothstep(t, LINES_END, SPIN_END)
    else finaleFx.spin = Math.max(0, 1 - (t - SPIN_END) / 1.5)

    if (t >= SPIN_END && !burstFired.current) {
      burstFired.current = true
      addTrauma(0.7)
    }
    if (burstRef.current) {
      const b = (t - SPIN_END) / BURST_SECONDS
      burstRef.current.visible = b > 0 && b < 1
      burstRef.current.scale.setScalar(1 + b * 28)
      ;(burstRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - b) * 0.8
    }

    if (phase === 'finale' && t >= CARD_AT) {
      if (feel.focus?.x === CORE.x && feel.focus?.z === CORE.z) feel.focus = null
      game.endFinale()
    }
  })

  return (
    <group>
      {WORLD_NODES.map((node, i) => (
        <mesh key={node.id} ref={el => { lines.current[i] = el }} visible={false}>
          {/* Unit length along Y; scaled to the gap each frame. */}
          <cylinderGeometry args={[0.05, 0.05, 1, 6, 1, true]} />
          <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      ))}
      <mesh ref={burstRef} position={CORE} visible={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial
          color={VOLT_GLOW}
          toneMapped={false}
          wireframe
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}
