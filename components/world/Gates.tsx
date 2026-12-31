import { Edges } from '@react-three/drei'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { WORLD, VOLT_GLOW } from '@/lib/world/palette'
import { DISTRICTS, GATE_HALF_WIDTH, gatePosition, type District } from '@/lib/world/districts'
import { districtLit, useGame } from '@/lib/world/gameState'
import GlowText from './GlowText'

// The sign hangs above the camera's height, so the camera passes under it, not through it.
const BAR_Y = 4.25
const SIGN_SIZE = 1.35

/** An archway over the main road. Dim until every project beyond it is lit. */
function Gate({ district }: { district: District }) {
  const lit = useGame(s => districtLit(s, district.id))
  const [x, z] = gatePosition(district)
  return (
    <group position={[x, 0, z]}>
      {[-GATE_HALF_WIDTH, GATE_HALF_WIDTH].map(px => (
        <group key={px} position={[px, 0, 0]}>
          <mesh position-y={BAR_Y / 2} castShadow receiveShadow>
            <boxGeometry args={[0.35, BAR_Y, 0.35]} />
            <meshToonMaterial color={WORLD.sceneryAlt} gradientMap={gradientMap} />
            <Edges color={WORLD.edge} />
          </mesh>
          <mesh position={[0, BAR_Y / 2, 0.19]}>
            <boxGeometry args={[0.06, BAR_Y * 0.8, 0.02]} />
            <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={lit ? 0.8 : 0.2} />
          </mesh>
        </group>
      ))}
      <mesh position-y={BAR_Y} castShadow>
        <boxGeometry args={[GATE_HALF_WIDTH * 2 + 0.7, 0.2, 0.4]} />
        <meshToonMaterial color={WORLD.sceneryAlt} gradientMap={gradientMap} />
        <Edges color={WORLD.edge} />
      </mesh>
      {/* The camera only ever looks one way, so the sign needs one face. */}
      <GlowText text={district.name} size={SIGN_SIZE} position={[0, BAR_Y + 0.75, 0]} opacity={lit ? 0.8 : 0.45} />
    </group>
  )
}

/** A name and arrow on the floor by the start, because two of the gates begin off screen. */
function FloorSign({ district: { name, corner } }: { district: District }) {
  const [cx, cz] = corner
  return (
    <group position={[cx * 2.1, 0.025, cz * 2.5]}>
      <GlowText text={name} size={0.75} rotation-x={-Math.PI / 2} opacity={0.5} />
      {/* A three-sided circle is a triangle that points right (+x). Stretched, so which end is the tip is clear. */}
      <mesh position={[cx * 1.15, 0, cz * 0.15]} rotation={[-Math.PI / 2, 0, Math.atan2(-cz, cx)]} scale={[1.7, 0.8, 1]}>
        <circleGeometry args={[0.2, 3]} />
        <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </group>
  )
}

export default function Gates() {
  return (
    <>
      {DISTRICTS.map(d => (
        <group key={d.id}>
          <Gate district={d} />
          <FloorSign district={d} />
        </group>
      ))}
    </>
  )
}
