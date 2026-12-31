import type { ReactElement } from 'react'
import { Edges } from '@react-three/drei'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { WORLD, VOLT_GLOW } from '@/lib/world/palette'
import { DISTRICTS, landmarkPosition, type DistrictId } from '@/lib/world/districts'
import { LANDMARK_RADIUS } from './worldConfig'
import { districtLit, useGame } from '@/lib/world/gameState'

/** Dark, solid material for a landmark's body. */
const Solid = ({ color = WORLD.sceneryAlt }: { color?: string }) => (
  <meshToonMaterial color={color} gradientMap={gradientMap} />
)
/** Glowing material: faint until the district is finished. */
const Glow = ({ lit, wireframe = false }: { lit: boolean; wireframe?: boolean }) => (
  <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} wireframe={wireframe} transparent opacity={lit ? 0.75 : 0.2} />
)

type Shape = (props: { lit: boolean }) => ReactElement

/** Games: a giant joystick. */
const Joystick: Shape = ({ lit }) => (
  <>
    <mesh position-y={1.1} castShadow>
      <boxGeometry args={[2.4, 1.2, 2.4]} />
      <Solid />
      <Edges color={WORLD.edge} />
    </mesh>
    <mesh position={[0.35, 4, 0]} rotation-z={-0.15} castShadow>
      <cylinderGeometry args={[0.2, 0.26, 4.8, 10]} />
      <Solid color={WORLD.edge} />
    </mesh>
    <mesh position={[0.75, 6.8, 0]}>
      <sphereGeometry args={[0.95, 20, 14]} />
      <Glow lit={lit} />
    </mesh>
  </>
)

/** Web: a wireframe globe. */
const Globe: Shape = ({ lit }) => (
  <>
    <mesh position-y={1.6} castShadow>
      <cylinderGeometry args={[0.2, 0.7, 2.4, 10]} />
      <Solid color={WORLD.edge} />
    </mesh>
    <mesh position-y={5.2} castShadow>
      <sphereGeometry args={[2.1, 20, 14]} />
      <Solid />
    </mesh>
    <mesh position-y={5.2}>
      <sphereGeometry args={[2.3, 14, 9]} />
      <Glow lit={lit} wireframe />
    </mesh>
  </>
)

/** Apple: a phone standing on end. */
const Phone: Shape = ({ lit }) => (
  <group position-y={4.4}>
    <mesh castShadow>
      <boxGeometry args={[3.2, 6.6, 0.4]} />
      <Solid />
      <Edges color={WORLD.edge} />
    </mesh>
    {/* App icons: three across, four down. */}
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} position={[((i % 3) - 1) * 0.92, 2 - Math.floor(i / 3) * 1.1, 0.22]}>
        <boxGeometry args={[0.6, 0.6, 0.03]} />
        <Glow lit={lit} />
      </mesh>
    ))}
    <mesh position={[0, -2.75, 0.22]}>
      <boxGeometry args={[1.2, 0.08, 0.03]} />
      <Glow lit={lit} />
    </mesh>
  </group>
)

/** Lab: a bubbling flask. */
const Flask: Shape = ({ lit }) => (
  <>
    <mesh position-y={2.3} castShadow>
      <coneGeometry args={[1.75, 3.6, 16, 1, true]} />
      <Solid />
    </mesh>
    <mesh position-y={1.35}>
      <cylinderGeometry args={[1.05, 1.78, 1.5, 16]} />
      <Glow lit={lit} wireframe />
    </mesh>
    <mesh position-y={4.2} castShadow>
      <cylinderGeometry args={[0.45, 0.45, 2.2, 12]} />
      <Solid />
      <Edges color={WORLD.edge} />
    </mesh>
    {[[0.1, 5.9, 0.28], [-0.35, 6.7, 0.4], [0.3, 7.7, 0.55]].map(([x, y, r]) => (
      <mesh key={y} position={[x, y, 0]}>
        <sphereGeometry args={[r, 12, 8]} />
        <Glow lit={lit} wireframe />
      </mesh>
    ))}
  </>
)

const SHAPES: Record<DistrictId, Shape> = { games: Joystick, web: Globe, apple: Phone, lab: Flask }

function Landmark({ id, position: [x, z] }: { id: DistrictId; position: [number, number] }) {
  const lit = useGame(s => districtLit(s, id))
  const Shape = SHAPES[id]
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.25} receiveShadow castShadow>
        <cylinderGeometry args={[LANDMARK_RADIUS, LANDMARK_RADIUS, 0.5, 24]} />
        <Solid color={WORLD.platform} />
      </mesh>
      <Shape lit={lit} />
    </group>
  )
}

/** Something tall in the far corner of each district, to steer by. Lights up when the district is finished. */
export default function Landmarks() {
  return (
    <>
      {DISTRICTS.map(d => (
        <Landmark key={d.id} id={d.id} position={landmarkPosition(d)} />
      ))}
    </>
  )
}
