import { useRef } from 'react'
import * as THREE from 'three'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import type { DioramaComponentProps } from './index'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { VOLT_GLOW } from '@/lib/world/palette'
import DioramaBase from './DioramaBase'
import DioramaHeroProp from './DioramaHeroProp'
import { useVisitBlend } from './useVisitBlend'

const TRACK = '#6a5a48'
const POST = '#4a4640'
const PAPER = '#3a3e48'

const GLOW = new THREE.Color(...VOLT_GLOW)
const UNLIT = new THREE.Color('#2f3a12')

const TRACK_TOP = 0.4
const TRACK_Z = 0.3
/** The four steps of a project: idea, interview, document, approval. The last is the gate. */
const STEPS = [-0.95, -0.4, 0.15, 0.7]
const START = STEPS[0]
const END = 1.05
const ARM_LENGTH = 0.62
const ARM_UP = 1.25

// The last two are short, to leave room for the tick.
const LINE_WIDTHS = [0.8, 0.66, 0.34, 0.26]
const LINE_LEFT = -0.4

/**
 * An idea rolls along the track. Each step it passes lights up and adds a line to
 * the document behind. The gate at the end only opens for whoever walks up to it,
 * because nothing gets past it without its owner's approval.
 */
function Pipeline({ id }: { id: string }) {
  const idea = useRef<Mesh>(null)
  const arm = useRef<Group>(null)
  const tick = useRef<Group>(null)
  const lamps = useRef<(Mesh | null)[]>([])
  const lines = useRef<(Mesh | null)[]>([])

  useVisitBlend(id, blend => {
    // The gate starts to lift before the idea gets there, so they never touch.
    const opened = THREE.MathUtils.smoothstep(blend, 0.3, 0.65)
    const x = THREE.MathUtils.lerp(START, END, THREE.MathUtils.smoothstep(blend, 0, 1))
    if (idea.current) idea.current.position.x = x
    if (arm.current) arm.current.rotation.x = -ARM_UP * opened
    lamps.current.forEach((lamp, i) => {
      if (!lamp) return
      const lit = THREE.MathUtils.smoothstep(x, STEPS[i] - 0.15, STEPS[i] + 0.05)
      ;(lamp.material as MeshBasicMaterial).color.copy(UNLIT).lerp(GLOW, lit)
    })
    lines.current.forEach((line, i) => {
      if (!line) return
      const written = Math.max(THREE.MathUtils.smoothstep(x, STEPS[i] - 0.1, STEPS[i] + 0.35), 0.01)
      line.scale.x = written
      line.position.x = LINE_LEFT + (LINE_WIDTHS[i] * written) / 2
    })
    if (tick.current) {
      const approved = THREE.MathUtils.smoothstep(blend, 0.85, 1)
      tick.current.visible = approved > 0.01
      tick.current.scale.setScalar(Math.max(approved, 0.01))
    }
  })

  return (
    <>
      <mesh ref={idea} position={[START, TRACK_TOP + 0.15, TRACK_Z]}>
        <icosahedronGeometry args={[0.13, 1]} />
        <meshBasicMaterial color={GLOW} toneMapped={false} />
      </mesh>
      {STEPS.map((x, i) => (
        <mesh key={x} ref={el => { lamps.current[i] = el }} position={[x, 0.2, TRACK_Z + 0.36]}>
          <boxGeometry args={[0.2, 0.08, 0.02]} />
          <meshBasicMaterial color={UNLIT} toneMapped={false} />
        </mesh>
      ))}
      {/* The barrier hinges at the back of the track and lies across it. */}
      <group ref={arm} position={[STEPS[3], TRACK_TOP + 0.3, TRACK_Z - 0.3]}>
        <mesh position-z={ARM_LENGTH / 2} castShadow>
          <boxGeometry args={[0.07, 0.07, ARM_LENGTH]} />
          <meshBasicMaterial color={GLOW} toneMapped={false} />
        </mesh>
      </group>
      <group position={[0, 1.68, -0.42]}>
        {LINE_WIDTHS.map((width, i) => (
          <mesh key={i} ref={el => { lines.current[i] = el }} position={[LINE_LEFT, 0.42 - i * 0.2, 0]} scale-x={0.01}>
            <planeGeometry args={[width, 0.06]} />
            <meshBasicMaterial color={GLOW} toneMapped={false} />
          </mesh>
        ))}
        {/* The approval: a tick made of two strokes that meet at the bottom. */}
        <group ref={tick} position={[0.22, -0.13, 0.02]} visible={false}>
          <mesh position={[-0.1, 0.05, 0]} rotation-z={-Math.PI / 4}>
            <planeGeometry args={[0.2, 0.07]} />
            <meshBasicMaterial color={GLOW} toneMapped={false} />
          </mesh>
          <mesh position={[0.09, 0.1, 0]} rotation-z={Math.PI / 4}>
            <planeGeometry args={[0.36, 0.07]} />
            <meshBasicMaterial color={GLOW} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </>
  )
}

function Stand() {
  return (
    <>
      <mesh position={[0.05, TRACK_TOP / 2, TRACK_Z]} castShadow receiveShadow>
        <boxGeometry args={[2.4, TRACK_TOP, 0.7]} />
        <meshToonMaterial color={TRACK} gradientMap={gradientMap} />
      </mesh>
      {/* The gate's post, behind the track. */}
      <mesh position={[STEPS[3], 0.4, TRACK_Z - 0.4]} castShadow>
        <boxGeometry args={[0.14, 0.8, 0.14]} />
        <meshToonMaterial color={POST} gradientMap={gradientMap} />
      </mesh>
      {/* The document, tall enough to read over the player's head. */}
      <mesh position={[0, 1.33, -0.47]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 1.9, 0.06]} />
        <meshToonMaterial color={PAPER} gradientMap={gradientMap} />
      </mesh>
    </>
  )
}

export default function ApprovalGate({ node, characterRef, onWalkTo }: DioramaComponentProps) {
  return (
    <DioramaBase position={node.position}>
      <Stand />
      <DioramaHeroProp node={node} characterRef={characterRef} onWalkTo={onWalkTo} labelHeight={2.65}>
        <Pipeline id={node.id} />
      </DioramaHeroProp>
    </DioramaBase>
  )
}
