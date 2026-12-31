import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Mesh, MeshBasicMaterial } from 'three'
import type { DioramaComponentProps } from './index'
import { toonGradientMap as gradientMap } from '@/lib/world/toonGradient'
import { damp } from '@/lib/world/feel'
import { game } from '@/lib/world/gameState'
import DioramaBase from './DioramaBase'
import DioramaHeroProp from './DioramaHeroProp'

const CASE = '#b8a888'
const KEYS = '#4a3c30'
const DESK = '#6a5a48'

// The machine's own start-up colours: a blue screen in a lighter blue border.
const SCREEN = new THREE.Color('#352879')
const BORDER = new THREE.Color('#6c5eb5')
// Two raster bars, dark at the edges and bright in the middle, with a gap after each.
const BARS = ['#433900', '#9a6759', '#b8c76f', '#ffffff', '#b8c76f', '#9a6759', '#433900', '#352879',
  '#352879', '#588d43', '#70a4b2', '#ffffff', '#70a4b2', '#588d43', '#352879', '#352879'].map(c => new THREE.Color(c))

const LINES = 16
const SCREEN_WIDTH = 0.98
const SCREEN_HEIGHT = 0.72
const LINE_HEIGHT = SCREEN_HEIGHT / LINES
const SCROLL_SPEED = 9 // lines per second

/**
 * The picture is a stack of thin strips. At rest they show the blue start-up
 * screen. While the player is here they roll through colour bars, the classic
 * demo effect made by changing the background colour as each line is drawn.
 */
function Picture({ id }: { id: string }) {
  const strips = useRef<(Mesh | null)[]>([])
  const cursor = useRef<Mesh>(null)
  const show = useRef(0)

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()
    const here = game.get().level === id
    const before = show.current
    show.current += ((here ? 1 : 0) - before) * damp(4, Math.min(delta, 1 / 20))
    if (cursor.current) cursor.current.visible = show.current < 0.1 && t % 1 < 0.5
    if (!here && show.current < 0.002 && before < 0.002) return
    strips.current.forEach((strip, i) => {
      if (!strip) return
      const color = BARS[(i + Math.floor(t * SCROLL_SPEED)) % BARS.length]
      ;(strip.material as MeshBasicMaterial).color.copy(SCREEN).lerp(color, show.current)
    })
  })

  return (
    // The colours are the point here, so they skip the stage re-skin.
    <group position={[0, 1.22, 0.02]} userData={{ keepColour: true }}>
      <mesh>
        <planeGeometry args={[SCREEN_WIDTH + 0.14, SCREEN_HEIGHT + 0.12]} />
        <meshBasicMaterial color={BORDER} />
      </mesh>
      {Array.from({ length: LINES }, (_, i) => (
        <mesh key={i} ref={el => { strips.current[i] = el }} position={[0, SCREEN_HEIGHT / 2 - (i + 0.5) * LINE_HEIGHT, 0.01]}>
          <planeGeometry args={[SCREEN_WIDTH, LINE_HEIGHT]} />
          <meshBasicMaterial color={SCREEN} />
        </mesh>
      ))}
      <mesh ref={cursor} position={[-0.4, 0.2, 0.02]}>
        <planeGeometry args={[0.07, 0.08]} />
        <meshBasicMaterial color={BORDER} />
      </mesh>
    </group>
  )
}

function Computer() {
  return (
    <>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[2, 0.5, 1.5]} />
        <meshToonMaterial color={DESK} gradientMap={gradientMap} />
      </mesh>
      {/* Monitor: a deep box, as they were, with a narrower back. */}
      <mesh position={[0, 1.2, -0.25]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 1.1, 0.5]} />
        <meshToonMaterial color={CASE} gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0, 1.15, -0.6]} castShadow>
        <boxGeometry args={[1, 0.8, 0.3]} />
        <meshToonMaterial color={CASE} gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0, 0.58, -0.25]} castShadow>
        <boxGeometry args={[0.7, 0.16, 0.5]} />
        <meshToonMaterial color={CASE} gradientMap={gradientMap} />
      </mesh>
      {/* The computer is its own keyboard: a wedge with rows of dark keys. */}
      <group position={[0, 0.58, 0.45]} rotation-x={0.16}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.14, 0.5]} />
          <meshToonMaterial color={CASE} gradientMap={gradientMap} />
        </mesh>
        {[-0.13, -0.02, 0.09, 0.19].map((z, row) => (
          <mesh key={z} position={[-0.08, 0.09, z]}>
            <boxGeometry args={[row === 3 ? 0.55 : 0.95, 0.05, 0.075]} />
            <meshToonMaterial color={KEYS} gradientMap={gradientMap} />
          </mesh>
        ))}
      </group>
    </>
  )
}

export default function HomeComputer({ node, characterRef, onWalkTo }: DioramaComponentProps) {
  return (
    <DioramaBase position={node.position}>
      <Computer />
      <DioramaHeroProp node={node} characterRef={characterRef} onWalkTo={onWalkTo} labelHeight={2.15}>
        <Picture id={node.id} />
      </DioramaHeroProp>
    </DioramaBase>
  )
}
