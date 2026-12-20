'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ARCADE_H, ARCADE_W, type ArcadeGame, type GameInput, type GameKey, type GameOptions, type GameSnapshot } from '@/lib/title/arcadeGame'
import { SPRITES, createInvaders } from '@/lib/title/invaders'
import { createBricks } from '@/lib/title/bricks'
import { createStack } from '@/lib/title/stack'
import { createSnake } from '@/lib/title/snake'
import { play, type Cue } from '@/lib/sound'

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

/** A spare ball, for the brick breaker's lives counter. */
function BallIcon() {
  return <span className="inline-block h-1.5 w-1.5 bg-current" aria-hidden />
}

type GameDef = {
  id: string
  /** The side tab's label. */
  tab: string
  /** The start screen's big title, one line per entry. */
  title: [string, string]
  /** HUD name for snapshot.level, and the banner shown when it goes up. */
  levelLabel: string
  hiKey: string
  create: (options: GameOptions) => ArcadeGame
  keys: string
  touch: string
  /** Icon for each spare life; games without lives leave it out. */
  life?: () => ReactNode
}

const GAMES: GameDef[] = [
  {
    id: 'shooter',
    tab: 'Shooter',
    title: ['Defend', 'the grid'],
    levelLabel: 'Wave',
    // The shooter's key predates the other games: kept so existing hi scores survive.
    hiKey: 'rick-arcade-hiscore',
    create: createInvaders,
    keys: '← → move · Space fire',
    touch: 'Drag · hold to fire',
    life: ShipIcon,
  },
  {
    id: 'bricks',
    tab: 'Bricks',
    title: ['Break', 'the wall'],
    levelLabel: 'Wall',
    hiKey: 'rick-arcade-hiscore-bricks',
    create: createBricks,
    keys: '← → move · Space launch',
    touch: 'Drag to move · tap to launch',
    life: BallIcon,
  },
  {
    id: 'stack',
    tab: 'Stack',
    title: ['Stack', 'the rows'],
    levelLabel: 'Level',
    hiKey: 'rick-arcade-hiscore-stack',
    create: createStack,
    keys: '← → move · ↑ turn · Space drop',
    touch: 'Tap sides · middle turns · low drops',
    life: undefined,
  },
  {
    id: 'snake',
    tab: 'Snake',
    title: ['Feed', 'the line'],
    levelLabel: 'Speed',
    hiKey: 'rick-arcade-hiscore-snake',
    create: createSnake,
    keys: 'Arrows steer',
    touch: 'Tap to turn',
    life: undefined,
  },
]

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

const KEYS: Record<string, GameKey> = {
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
  ' ': 'fire',
}

interface ArcadeProps {
  /** Called on Escape, e.g. to leave the full-screen arcade page. */
  onExit?: () => void
  className?: string
}

/**
 * The title screen's mini arcade: four games (lib/title/*) behind tabs down the screen's left
 * edge. The canvas holds only the play field; the HUD and the start, level and game over
 * screens are HTML in the site's own type. Space or a tap starts a game. While one is being
 * played it owns the arrow keys, so the title menu's ▲▼ don't move underneath it. Marked
 * data-arcade so the title's ship shooting ignores clicks here.
 */
export default function Arcade({ onExit, className = '' }: ArcadeProps) {
  const [gameIndex, setGameIndex] = useState(0)
  const def = GAMES[gameIndex]
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onExitRef = useRef(onExit)
  const [snap, setSnap] = useState<GameSnapshot>({ state: 'ready', score: 0, hi: 0, lives: 3, level: 1 })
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
    // The attract demo plays itself silently: only a real game makes sound. Game over is the
    // one cue sent from outside play, and games send it only when a real game ends.
    const sfx = (cue: Cue) => {
      if (game.state === 'playing' || game.state === 'dying' || cue === 'over') play(cue)
    }
    const game = def.create({
      fontFamily: monoFont,
      hiScore: Number(localStorage.getItem(def.hiKey)) || 0,
      onHiScore: s => localStorage.setItem(def.hiKey, String(s)),
      onChange: setSnap,
      calm,
      sfx,
    })

    const none = () => ({ left: false, right: false, up: false, down: false, fire: false })
    const input: GameInput = { ...none(), pressed: none(), pointer: null }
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
      input.pressed = none()
      render()
      raf = requestAnimationFrame(loop)
    }

    // Capture phase on window, so during play this runs before the title menu's listener and
    // can stop it seeing the arrow keys.
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const key = e.key.toLowerCase()
      if (key === 'escape' && down) {
        onExitRef.current?.()
        return
      }
      const action = KEYS[key]
      if (!action) return
      const inPlay = game.state === 'playing' || game.state === 'dying'
      // Space always belongs to the arcade (it would otherwise press the focused button).
      if (!inPlay && action !== 'fire') return
      e.preventDefault()
      e.stopPropagation()
      input[action] = down
      if (down && !e.repeat) input.pressed[action] = true
      if (down && action === 'fire') game.press()
    }
    const keyDown = (e: KeyboardEvent) => onKey(e, true)
    const keyUp = (e: KeyboardEvent) => onKey(e, false)
    // Let go of everything if the window loses focus mid-press, or the player keeps sliding.
    const blur = () => Object.assign(input, none(), { pointer: null })

    const toLogical = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: (e.clientX - rect.left - offX) / scale, y: (e.clientY - rect.top - offY) / scale }
    }
    const pointerDown = (e: PointerEvent) => {
      box.setPointerCapture(e.pointerId)
      const wasPlaying = game.state === 'playing'
      game.press()
      input.pointer = toLogical(e)
      if (wasPlaying) game.tap?.(input.pointer.x, input.pointer.y)
    }
    const pointerMove = (e: PointerEvent) => {
      if (input.pointer) input.pointer = toLogical(e)
    }
    const pointerUp = () => {
      input.pointer = null
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(box)
    window.addEventListener('keydown', keyDown, true)
    window.addEventListener('keyup', keyUp, true)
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
      window.removeEventListener('keydown', keyDown, true)
      window.removeEventListener('keyup', keyUp, true)
      window.removeEventListener('blur', blur)
      box.removeEventListener('pointerdown', pointerDown)
      box.removeEventListener('pointermove', pointerMove)
      box.removeEventListener('pointerup', pointerUp)
      box.removeEventListener('pointercancel', pointerUp)
    }
  }, [def])

  const prompt = touch ? 'Tap to play' : 'Press Space'
  const reserve = snap.state === 'playing' || snap.state === 'dying' ? snap.lives - 1 : snap.lives
  const label = 'font-mono text-[10px] tracking-[0.25em] uppercase'
  const Life = def.life

  return (
    <div data-arcade className={`grid grid-cols-[auto_1fr] gap-x-2 gap-y-3 select-none ${className}`}>
      <div className={`col-start-2 row-start-1 flex items-baseline justify-between ${label} text-bone/50`}>
        <span>
          Score <span className="ml-2 text-volt tabular-nums">{pad(snap.score)}</span>
        </span>
        <span>
          {def.levelLabel} <span className="ml-2 text-bone tabular-nums">{snap.level}</span>
        </span>
        <span>
          Hi <span className="ml-2 text-bone tabular-nums">{pad(snap.hi)}</span>
        </span>
      </div>

      {/* Game select: tabs down the screen's left edge, read bottom to top like a cabinet's side art. */}
      <div role="tablist" aria-label="Games" aria-orientation="vertical" className="col-start-1 row-start-2 flex flex-col gap-1">
        {GAMES.map((g, i) => {
          const active = i === gameIndex
          return (
            <button
              key={g.id}
              role="tab"
              aria-selected={active}
              onClick={e => {
                if (i !== gameIndex) play('select')
                setGameIndex(i)
                // Drop focus so Space goes to the game rather than re-pressing the tab.
                e.currentTarget.blur()
              }}
              className={`arcade-tab flex-1 min-h-0 w-7 border-y border-r font-mono text-[10px] tracking-[0.25em] uppercase transition-colors ${
                active
                  ? 'border-volt/60 bg-volt/10 text-volt'
                  : 'border-bone/10 text-bone/40 hover:text-bone hover:border-bone/30'
              }`}
            >
              {g.tab}
            </button>
          )
        })}
      </div>

      <div className="col-start-2 row-start-2 relative border border-bone/10 bg-ink">
        <Corners />
        <div
          ref={boxRef}
          className="relative w-full touch-none"
          style={{ aspectRatio: `${ARCADE_W} / ${ARCADE_H}` }}
        >
          <canvas ref={canvasRef} aria-label={`Arcade: ${def.tab}`} className="absolute inset-0" />

          {snap.state === 'ready' && (
            <div className="arcade-overlay">
              <p className={`${label} text-bone/50 mb-2`}>Mini game</p>
              <p className="kin-slam font-display uppercase text-volt text-[clamp(2rem,4.2vw,3.25rem)] leading-[0.9] text-center">
                {def.title[0]}
                <br />
                {def.title[1]}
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
              key={`${def.id}-${snap.level}`}
              className="arcade-wave pointer-events-none absolute inset-x-0 top-[44%] text-center font-display uppercase text-volt text-[clamp(1.5rem,3vw,2.25rem)]"
            >
              {def.levelLabel} {snap.level}
            </p>
          )}
        </div>
      </div>

      <div className={`col-start-2 row-start-3 flex items-center justify-between gap-4 whitespace-nowrap ${label} text-bone/40`}>
        <span className="flex items-center gap-1.5 text-volt" aria-label={Life ? `${reserve} spare lives` : undefined}>
          {Life && Array.from({ length: Math.max(0, reserve) }, (_, i) => <Life key={i} />)}
        </span>
        <span className="truncate">{touch ? def.touch : def.keys}</span>
      </div>
    </div>
  )
}
