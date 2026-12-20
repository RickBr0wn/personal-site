'use client'

import { useEffect, useRef, useState } from 'react'
import { ARCADE_H, ARCADE_W, SPRITES, createArcade, type ArcadeInput, type ArcadeSnapshot } from '@/lib/title/arcade'

const HI_SCORE_KEY = 'rick-arcade-hiscore'

/** Wide enough, and not too tall, for the arcade to sit beside the title without covering it. */
export const ARCADE_PANEL_QUERY = '(min-width: 1024px) and (min-aspect-ratio: 5/4)'

const pad = (n: number) => String(n).padStart(6, '0')

/** The player's ship as a tiny pixel SVG, for the lives counter. */
function ShipIcon() {
  const rows = SPRITES.player
  return (
    <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} className="h-2.5 w-auto" shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />)),
      )}
    </svg>
  )
}

/** HUD-style volt corner brackets around the screen. */
function Corners() {
  const base = 'absolute w-3 h-3 border-volt pointer-events-none'
  return (
    <>
      <span className={`${base} -top-px -left-px border-t-2 border-l-2`} />
      <span className={`${base} -top-px -right-px border-t-2 border-r-2`} />
      <span className={`${base} -bottom-px -left-px border-b-2 border-l-2`} />
      <span className={`${base} -bottom-px -right-px border-b-2 border-r-2`} />
    </>
  )
}

interface ArcadeProps {
  /** Called on Escape, e.g. to leave the full-screen arcade page. */
  onExit?: () => void
  className?: string
}

/**
 * The title screen's shooter (lib/title/arcade.ts). The canvas holds only the play field; the
 * HUD and the start, wave and game over screens are HTML in the site's own type. Arrow keys or
 * A/D move, Space fires. A pointer on the screen steers toward it and fires while held. Marked
 * data-arcade so the title's ship shooting ignores clicks here.
 */
export default function Arcade({ onExit, className = '' }: ArcadeProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onExitRef = useRef(onExit)
  const [snap, setSnap] = useState<ArcadeSnapshot>({ state: 'ready', score: 0, hi: 0, lives: 3, wave: 1 })
  const [touch, setTouch] = useState(false)

  useEffect(() => {
    onExitRef.current = onExit
  })

  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!box || !canvas || !ctx) return

    setTouch(window.matchMedia('(pointer: coarse)').matches)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const monoFont =
      getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() || 'monospace'
    const game = createArcade({
      fontFamily: monoFont,
      hiScore: Number(localStorage.getItem(HI_SCORE_KEY)) || 0,
      onHiScore: s => localStorage.setItem(HI_SCORE_KEY, String(s)),
      onChange: setSnap,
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
      scale = Math.min(width / ARCADE_W, height / ARCADE_H)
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
      box.setPointerCapture(e.pointerId)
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
    // On the box, not the canvas, so taps on the HTML overlays count too.
    box.addEventListener('pointerdown', pointerDown)
    box.addEventListener('pointermove', pointerMove)
    box.addEventListener('pointerup', pointerUp)
    box.addEventListener('pointercancel', pointerUp)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
      box.removeEventListener('pointerdown', pointerDown)
      box.removeEventListener('pointermove', pointerMove)
      box.removeEventListener('pointerup', pointerUp)
      box.removeEventListener('pointercancel', pointerUp)
    }
  }, [])

  const prompt = touch ? 'Tap to play' : 'Press Space'
  const reserve = snap.state === 'playing' || snap.state === 'dying' ? snap.lives - 1 : snap.lives
  const label = 'font-mono text-[10px] tracking-[0.25em] uppercase'

  return (
    <div data-arcade className={`flex flex-col gap-3 select-none ${className}`}>
      <div className={`flex items-baseline justify-between ${label} text-bone/50`}>
        <span>
          Score <span className="ml-2 text-volt tabular-nums">{pad(snap.score)}</span>
        </span>
        <span>
          Wave <span className="ml-2 text-bone tabular-nums">{snap.wave}</span>
        </span>
        <span>
          Hi <span className="ml-2 text-bone tabular-nums">{pad(snap.hi)}</span>
        </span>
      </div>

      <div className="relative border border-bone/10 bg-ink">
        <Corners />
        <div
          ref={boxRef}
          className="relative w-full touch-none"
          style={{ aspectRatio: `${ARCADE_W} / ${ARCADE_H}` }}
        >
          <canvas ref={canvasRef} aria-label="Arcade shooter" className="absolute inset-0" />

          {snap.state === 'ready' && (
            <div className="arcade-overlay">
              <p className={`${label} text-bone/50 mb-2`}>Mini game</p>
              <p className="kin-slam font-display uppercase text-volt text-[clamp(2rem,4.2vw,3.25rem)] leading-[0.9] text-center">
                Defend
                <br />
                the grid
              </p>
              <p className={`arcade-blink mt-5 ${label} text-bone`}>{prompt}</p>
            </div>
          )}

          {snap.state === 'over' && (
            <div className="arcade-overlay">
              <p className="kin-slam font-display uppercase text-volt text-[clamp(2rem,4.2vw,3.25rem)] leading-[0.9]">
                Game over
              </p>
              <p className={`mt-3 ${label} text-bone/60`}>
                {snap.score > 0 && snap.score >= snap.hi ? 'New hi score · ' : 'Score · '}
                <span className="text-volt tabular-nums">{pad(snap.score)}</span>
              </p>
              <p className={`arcade-blink arcade-late mt-5 ${label} text-bone`}>{prompt}</p>
            </div>
          )}

          {snap.state === 'playing' && (
            <p
              key={snap.wave}
              className="arcade-wave pointer-events-none absolute inset-x-0 top-[44%] text-center font-display uppercase text-volt text-[clamp(1.5rem,3vw,2.25rem)]"
            >
              Wave {snap.wave}
            </p>
          )}
        </div>
      </div>

      <div className={`flex items-center justify-between gap-4 whitespace-nowrap ${label} text-bone/40`}>
        <span className="flex items-center gap-1.5 text-volt" aria-label={`${reserve} spare ships`}>
          {Array.from({ length: Math.max(0, reserve) }, (_, i) => (
            <ShipIcon key={i} />
          ))}
        </span>
        <span>{touch ? 'Drag · hold to fire' : '← → move · Space fire'}</span>
      </div>
    </div>
  )
}
