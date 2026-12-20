'use client'

import { useEffect, useRef } from 'react'
import { ARCADE_H, ARCADE_W, createArcade, type ArcadeInput } from '@/lib/title/arcade'

const HI_SCORE_KEY = 'rick-arcade-hiscore'

/** Wide enough, and not too tall, for the arcade to sit beside the title without covering it. */
export const ARCADE_PANEL_QUERY = '(min-width: 1024px) and (min-aspect-ratio: 5/4)'

interface ArcadeProps {
  /** Called on Escape, e.g. to leave the full-screen arcade page. */
  onExit?: () => void
  className?: string
}

/**
 * The title screen's shooter (lib/title/arcade.ts) on a canvas that fills its parent. Arrow keys
 * or A/D move, Space fires. A pointer (touch or mouse) on the canvas steers toward it and fires
 * while held. Marked data-arcade so the title's ship shooting ignores clicks here.
 */
export default function Arcade({ onExit, className = '' }: ArcadeProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onExitRef = useRef(onExit)
  useEffect(() => {
    onExitRef.current = onExit
  })

  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!box || !canvas || !ctx) return

    const coarse = window.matchMedia('(pointer: coarse)').matches
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const monoFont =
      getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() || 'monospace'
    const game = createArcade({
      fontFamily: monoFont,
      hiScore: Number(localStorage.getItem(HI_SCORE_KEY)) || 0,
      onHiScore: s => localStorage.setItem(HI_SCORE_KEY, String(s)),
      startPrompt: coarse ? 'TAP TO PLAY' : 'PRESS SPACE',
      calm,
    })

    const input: ArcadeInput = { left: false, right: false, fire: false, targetX: null }
    // Logical-to-CSS-pixel scale and the letterbox offset, kept for pointer maths.
    let scale = 1
    let offX = 0
    let offY = 0
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const { width, height } = box.getBoundingClientRect()
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      // Whole device pixels per game pixel keeps the sprites crisp, unless rounding down
      // would shrink the game noticeably (a phone at 3.7 would drop to 3).
      const fit = Math.min(width / ARCADE_W, height / ARCADE_H) * dpr
      scale = (Math.floor(fit) / fit > 0.85 ? Math.floor(fit) : fit) / dpr
      offX = (width - ARCADE_W * scale) / 2
      offY = (height - ARCADE_H * scale) / 2
    }

    const render = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = '#0b0b0d'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offX * dpr, offY * dpr)
      ctx.imageSmoothingEnabled = false
      game.draw(ctx)
    }

    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      game.update(dt, input)
      render()
      raf = requestAnimationFrame(loop)
    }

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const key = e.key.toLowerCase()
      if (key === 'arrowleft' || key === 'a') input.left = down
      else if (key === 'arrowright' || key === 'd') input.right = down
      else if (key === ' ') {
        // Also stops Space pressing whichever menu button has focus.
        e.preventDefault()
        input.fire = down
      } else if (key === 'escape' && down) onExitRef.current?.()
      else return
      if (down) game.press()
    }
    const keyDown = (e: KeyboardEvent) => onKey(e, true)
    const keyUp = (e: KeyboardEvent) => onKey(e, false)
    // Let go of everything if the window loses focus mid-press, or the ship keeps sliding.
    const blur = () => Object.assign(input, { left: false, right: false, fire: false, targetX: null })

    const toLogicalX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect()
      return (clientX - rect.left - offX) / scale
    }
    const pointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId)
      game.press()
      input.targetX = toLogicalX(e.clientX)
      input.fire = true
    }
    const pointerMove = (e: PointerEvent) => {
      if (input.targetX !== null) input.targetX = toLogicalX(e.clientX)
    }
    const pointerUp = () => {
      input.targetX = null
      input.fire = false
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(box)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', blur)
    canvas.addEventListener('pointerdown', pointerDown)
    canvas.addEventListener('pointermove', pointerMove)
    canvas.addEventListener('pointerup', pointerUp)
    canvas.addEventListener('pointercancel', pointerUp)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
      canvas.removeEventListener('pointerdown', pointerDown)
      canvas.removeEventListener('pointermove', pointerMove)
      canvas.removeEventListener('pointerup', pointerUp)
      canvas.removeEventListener('pointercancel', pointerUp)
    }
  }, [])

  return (
    <div ref={boxRef} data-arcade className={`relative overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        aria-label="Arcade shooter. Arrow keys move, Space fires."
        className="absolute inset-0 touch-none"
      />
    </div>
  )
}
