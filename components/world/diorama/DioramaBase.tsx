import { useLayoutEffect, useRef } from 'react'
import type { Group } from 'three'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { applyStageTheme } from '@/lib/world/stageTheme'
import { PLATFORM_HEIGHT, STEP_COUNT, STEP_DEPTH, STEP_WIDTH_RATIO } from '@/lib/world/dioramaGeometry'
import { WORLD } from '@/lib/world/palette'

interface DioramaBaseProps {
  position: [number, number, number]
  rotationY?: number
  elevated?: boolean
  platformSize?: [number, number]
  children: React.ReactNode
}

const PLATFORM_COLOR = WORLD.platform
const STEP_COLOR = WORLD.platformStep

export default function DioramaBase({
  position,
  rotationY = 0,
  elevated = false,
  platformSize = [4, 4],
  children,
}: DioramaBaseProps) {
  const [width, depth] = platformSize
  const root = useRef<Group>(null)

  // Re-skin the whole diorama, platform included, in the night-stage style.
  useLayoutEffect(() => (root.current ? applyStageTheme(root.current) : undefined), [])

  return (
    <group ref={root} position={position} rotation={[0, rotationY, 0]}>
      {elevated && (
        <>
          <mesh position={[0, PLATFORM_HEIGHT / 2, 0]} receiveShadow castShadow>
            <boxGeometry args={[width, PLATFORM_HEIGHT, depth]} />
            <meshToonMaterial color={PLATFORM_COLOR} gradientMap={gradientMap} />
          </mesh>
          {Array.from({ length: STEP_COUNT }, (_, i) => {
            const stepFromTop = STEP_COUNT - i
            const stepHeight = (PLATFORM_HEIGHT * stepFromTop) / (STEP_COUNT + 1)
            const stepZ = depth / 2 + STEP_DEPTH * i + STEP_DEPTH / 2
            return (
              <mesh key={i} position={[0, stepHeight / 2, stepZ]} receiveShadow castShadow>
                <boxGeometry args={[width * STEP_WIDTH_RATIO, stepHeight, STEP_DEPTH]} />
                <meshToonMaterial color={STEP_COLOR} gradientMap={gradientMap} />
              </mesh>
            )
          })}
        </>
      )}
      <group position={[0, elevated ? PLATFORM_HEIGHT : 0, 0]}>{children}</group>
    </group>
  )
}
