import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'
import type { CollectibleData } from './worldConfig'
import { VOLT_GLOW, WORLD } from '@/lib/world/palette'
import { addTrauma, emitDust } from '@/lib/world/feel'
import { game } from '@/lib/world/gameState'

const PICKUP_RADIUS = 1.2
const POP_TIME = 0.35

// A little processor: dark package, glowing die and pins. Sizes in world units.
const PACKAGE = 0.46
const THICK = 0.07
const PINS_PER_SIDE = 4
const PIN_PITCH = 0.09
const PIN_GLOW: [number, number, number] = [0.9, 1.25, 0.3] // dimmer than the die, so the die leads
const TILT = 0.6 // tipped back so the top face catches the camera as it spins

/** Pin offsets along one side, centred. */
const PIN_OFFSETS = Array.from({ length: PINS_PER_SIDE }, (_, i) => (i - (PINS_PER_SIDE - 1) / 2) * PIN_PITCH)

interface CollectibleProps {
  data: CollectibleData
  characterRef: React.RefObject<Group | null>
  onCollect: () => void
}

/** A spinning, glowing computer chip. Run into it to collect it: it pops, shakes the camera and fires onCollect. */
export default function Collectible({ data, characterRef, onCollect }: CollectibleProps) {
  const groupRef = useRef<Group>(null)
  const glowRef = useRef<THREE.Mesh>(null)
  // One set of materials per chip, so the pop can fade this chip alone.
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: '#15161a', roughness: 0.35, metalness: 0.6, transparent: true }),
      die: new THREE.MeshBasicMaterial({ color: new THREE.Color(...VOLT_GLOW), toneMapped: false, transparent: true }),
      pin: new THREE.MeshBasicMaterial({ color: new THREE.Color(...PIN_GLOW), toneMapped: false, transparent: true }),
      floor: new THREE.MeshBasicMaterial({ color: WORLD.volt, transparent: true, opacity: 0.12, depthWrite: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(mats).forEach(m => m.dispose()), [mats])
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
    mats.body.opacity = mats.die.opacity = mats.pin.opacity = 1 - k
    mats.floor.opacity = 0.12 * (1 - k)
    if (k >= 1) {
      group.visible = false
      if (glowRef.current) glowRef.current.visible = false
    }
  })

  return (
    <>
      {/* Soft lime pool on the floor, so a chip reads from a distance. */}
      <mesh ref={glowRef} rotation-x={-Math.PI / 2} position={[pos.x, 0.02, pos.z]} material={mats.floor}>
        <circleGeometry args={[0.6, 32]} />
      </mesh>
      <group ref={groupRef} position={[pos.x, 1, pos.z]}>
        <group rotation-x={TILT}>
          {/* Package */}
          <mesh material={mats.body}>
            <boxGeometry args={[PACKAGE, THICK, PACKAGE]} />
          </mesh>
          {/* Glowing die on both faces, so it shines whichever way it's turned */}
          {[1, -1].map(side => (
            <mesh key={side} position-y={side * (THICK / 2 + 0.008)} material={mats.die}>
              <boxGeometry args={[0.22, 0.016, 0.22]} />
            </mesh>
          ))}
          {/* Pin 1 marker */}
          <mesh position={[-0.16, THICK / 2 + 0.004, -0.16]} rotation-x={-Math.PI / 2} material={mats.die}>
            <circleGeometry args={[0.02, 12]} />
          </mesh>
          {/* Pins on all four sides: each side is the same row, turned a quarter */}
          {[0, 1, 2, 3].map(side => (
            <group key={side} rotation-y={(side * Math.PI) / 2}>
              {PIN_OFFSETS.map(o => (
                <mesh key={o} position={[o, 0, PACKAGE / 2 + 0.03]} material={mats.pin}>
                  <boxGeometry args={[0.035, 0.022, 0.07]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      </group>
    </>
  )
}
