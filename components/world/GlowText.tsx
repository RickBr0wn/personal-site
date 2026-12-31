import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeElements } from '@react-three/fiber'
import { VOLT_GLOW } from '@/lib/world/palette'

const FONT_PX = 160
const PAD = 16

type GlowTextProps = Omit<ThreeElements['mesh'], 'args'> & {
  text: string
  /** Letter height in world units, roughly. */
  size: number
  opacity?: number
}

/**
 * Glowing words in the site's display font, drawn once to a 2D canvas and used as
 * a texture. Cheaper than 3D letters, and unlike a DOM label it sits in the scene:
 * things can pass in front of it, and it fades with the fog.
 */
export default function GlowText({ text, size, opacity = 1, ...mesh }: GlowTextProps) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    // next/font gives the font a generated name, held in this CSS variable.
    const family = getComputedStyle(document.documentElement).getPropertyValue('--font-anton') || 'Impact'
    const font = `${FONT_PX}px ${family}, Impact, sans-serif`
    const letters = text.toUpperCase()
    ctx.font = font
    canvas.width = Math.ceil(ctx.measureText(letters).width) + PAD * 2
    canvas.height = FONT_PX + PAD * 2
    ctx.font = font // resizing a canvas resets it
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letters, canvas.width / 2, canvas.height / 2)
    return { texture: new THREE.CanvasTexture(canvas), aspect: canvas.width / canvas.height }
  }, [text])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <mesh {...mesh}>
      <planeGeometry args={[size * aspect, size]} />
      <meshBasicMaterial map={texture} color={VOLT_GLOW} toneMapped={false} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}
