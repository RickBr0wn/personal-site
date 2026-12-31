import { useRef } from 'react'
import * as THREE from 'three'
import type { Group, Mesh } from 'three'
import type { DioramaComponentProps } from './index'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { VOLT_GLOW } from '@/lib/world/palette'
import DioramaBase from './DioramaBase'
import DioramaHeroProp from './DioramaHeroProp'
import { useVisitBlend } from './useVisitBlend'

const STEEL = '#8a8f98'
const FRAME = '#4a4640'
const PLATE = '#c9853a'

const BAR_LOW = 0.62
const BAR_HIGH = 1.45
const BAR_Z = 0.35
/** Where the extra plates wait, off the ends of the bar, and where they end up. */
const PLATE_OUT = 1.35
const PLATE_ON = 0.93

const CHART_HEIGHTS = [0.35, 0.5, 0.62, 0.85, 1.05, 1.35]
const CHART_FLAT = 0.12

function Plate({ radius }: { radius: number }) {
  return (
    <mesh rotation-z={Math.PI / 2} castShadow>
      <cylinderGeometry args={[radius, radius, 0.09, 16]} />
      <meshToonMaterial color={PLATE} gradientMap={gradientMap} />
    </mesh>
  )
}

function Rack() {
  return (
    <>
      {[-0.62, 0.62].map(x => (
        <group key={x} position={[x, 0, 0.15]}>
          <mesh position-y={0.85} castShadow receiveShadow>
            <boxGeometry args={[0.1, 1.7, 0.1]} />
            <meshToonMaterial color={FRAME} gradientMap={gradientMap} />
          </mesh>
          <mesh position={[0, 0.04, 0.1]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.08, 0.9]} />
            <meshToonMaterial color={FRAME} gradientMap={gradientMap} />
          </mesh>
        </group>
      ))}
    </>
  )
}

/** Walk up and the lift goes well: the bar rises, more weight goes on and the chart climbs. */
function Lift({ id }: { id: string }) {
  const bar = useRef<Group>(null)
  const extras = useRef<(Group | null)[]>([])
  const chart = useRef<(Mesh | null)[]>([])

  useVisitBlend(id, blend => {
    // Plates first, then the lift.
    const loaded = THREE.MathUtils.smoothstep(blend, 0, 0.45)
    const lifted = THREE.MathUtils.smoothstep(blend, 0.35, 1)
    if (bar.current) bar.current.position.y = THREE.MathUtils.lerp(BAR_LOW, BAR_HIGH, lifted)
    extras.current.forEach((plate, i) => {
      if (!plate) return
      plate.visible = loaded > 0.01
      plate.scale.setScalar(Math.max(loaded, 0.01))
      plate.position.x = (i === 0 ? -1 : 1) * THREE.MathUtils.lerp(PLATE_OUT, PLATE_ON, loaded)
    })
    chart.current.forEach((column, i) => {
      if (!column) return
      const start = (i / CHART_HEIGHTS.length) * 0.5
      const height = THREE.MathUtils.lerp(CHART_FLAT, CHART_HEIGHTS[i], THREE.MathUtils.smoothstep(blend, start, start + 0.5))
      column.scale.y = height
      column.position.y = height / 2
    })
  })

  return (
    <>
      <group ref={bar} position={[0, BAR_LOW, BAR_Z]}>
        <mesh rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 2.2, 8]} />
          <meshToonMaterial color={STEEL} gradientMap={gradientMap} />
        </mesh>
        {[-0.8, 0.8].map(x => (
          <group key={x} position-x={x}>
            <Plate radius={0.36} />
          </group>
        ))}
        {[0, 1].map(i => (
          <group key={i} ref={el => { extras.current[i] = el }} visible={false}>
            <Plate radius={0.28} />
          </group>
        ))}
      </group>
      {/* The progress chart, one unit tall so its height is simply its scale. */}
      {CHART_HEIGHTS.map((_, i) => (
        <mesh key={i} ref={el => { chart.current[i] = el }} position={[(i - 2.5) * 0.3, CHART_FLAT / 2, -0.9]} scale-y={CHART_FLAT}>
          <boxGeometry args={[0.2, 1, 0.08]} />
          <meshBasicMaterial color={VOLT_GLOW} toneMapped={false} transparent opacity={0.45} />
        </mesh>
      ))}
    </>
  )
}

export default function BarbellRack({ node, characterRef, onWalkTo }: DioramaComponentProps) {
  return (
    <DioramaBase position={node.position}>
      <Rack />
      <DioramaHeroProp node={node} characterRef={characterRef} onWalkTo={onWalkTo} labelHeight={2.2}>
        <Lift id={node.id} />
      </DioramaHeroProp>
    </DioramaBase>
  )
}
