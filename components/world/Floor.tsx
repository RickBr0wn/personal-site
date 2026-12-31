import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Grid } from '@react-three/drei'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { WORLD } from '@/lib/world/palette'

// Runs well past the fence, so the edge is lost in the fog.
const SIZE = 120

interface FloorProps {
  onFloorClick?: (point: THREE.Vector3) => void
  onFloorDoubleClick?: (point: THREE.Vector3) => void
}

export default function Floor({ onFloorClick, onFloorDoubleClick }: FloorProps) {
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onFloorClick?.(e.point)
  }

  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onFloorDoubleClick?.(e.point)
  }

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={handleClick} onDoubleClick={handleDoubleClick}>
        <planeGeometry args={[SIZE, SIZE, 24, 24]} />
        <meshToonMaterial color={WORLD.ground} gradientMap={gradientMap} />
      </mesh>
      <Grid
        position={[0, 0.005, 0]}
        args={[SIZE, SIZE]}
        cellSize={1}
        cellThickness={0.6}
        cellColor={WORLD.gridCell}
        sectionSize={5}
        sectionThickness={1}
        sectionColor={WORLD.gridSection}
        fadeDistance={55}
        fadeStrength={1.5}
        followCamera={false}
        infiniteGrid={false}
      />
    </>
  )
}
