// What every arcade game shares: one logical screen size, the input the page feeds in each
// frame, and the snapshot it reports back for the HTML HUD and overlays. Each game is plain
// data plus canvas draw calls in its own file; components/title/Arcade.tsx hosts them.

import type { Cue } from '@/lib/sound'

export const ARCADE_W = 200
export const ARCADE_H = 250

export const VOLT = '#d4ff3a'
export const BONE = '#f2f1ec'
export const INK = '#0b0b0d'

export type GameState = 'ready' | 'playing' | 'dying' | 'over'

/** What the page shows around the canvas. `level` is the wave, wall or speed level. */
export type GameSnapshot = { state: GameState; score: number; hi: number; lives: number; level: number }

export type GameKey = 'left' | 'right' | 'up' | 'down' | 'fire'

export type GameInput = Record<GameKey, boolean> & {
  /**
   * Keys that went down since the last update, latched by the page. A tap shorter than a frame
   * never shows in the held flags above, so one-shot actions read these instead.
   */
  pressed: Record<GameKey, boolean>
  /** Where a held pointer is, in logical units, or null when nothing is pressed. */
  pointer: { x: number; y: number } | null
}

export interface GameOptions {
  fontFamily: string
  hiScore: number
  onHiScore: (score: number) => void
  /** Called whenever anything in GameSnapshot changes. */
  onChange: (snapshot: GameSnapshot) => void
  /** Reduced motion: the attract screen holds still and lights don't blink. */
  calm: boolean
  /**
   * Sound effect hook. Games call it for things that happen in play; the host drops the calls
   * made while the attract demo runs, so games needn't check.
   */
  sfx?: (cue: Cue) => void
}

export interface ArcadeGame {
  update: (dt: number, input: GameInput) => void
  draw: (ctx: CanvasRenderingContext2D) => void
  /** Space or a tap: starts a game from the attract or game over screens. */
  press: () => void
  /** A tap on the screen during play, for games steered by taps rather than a held pointer. */
  tap?: (x: number, y: number) => void
  readonly state: GameState
}

/** Debris and score popups, shared by the games that break things. */
export function createEffects() {
  type Bit = { x: number; y: number; vx: number; vy: number; life: number; color: string }
  type Popup = { x: number; y: number; text: string; life: number }
  const bits: Bit[] = []
  const popups: Popup[] = []

  return {
    /** Throws a w x h block of pixels outward from (x, y). */
    burst(x: number, y: number, w: number, h: number, color = VOLT, vx = 0) {
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          const v = 6 + Math.random() * 14
          bits.push({
            x: x + c,
            y: y + r,
            vx: (c - w / 2) * v + vx * 0.3,
            vy: (r - h / 2) * v - 50 - Math.random() * 40,
            life: 1,
            color,
          })
        }
      }
    },
    bit(x: number, y: number, vx: number, vy: number, color: string) {
      bits.push({ x, y, vx, vy, life: 1, color })
    },
    popup(x: number, y: number, text: string) {
      popups.push({ x, y, text, life: 1.4 })
    },
    update(dt: number) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const d = bits[i]
        d.life -= dt * 1.2
        if (d.life <= 0) {
          bits.splice(i, 1)
          continue
        }
        d.vy += 220 * dt
        d.vx *= 1 - 1.5 * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i]
        p.life -= dt
        p.y -= 10 * dt
        if (p.life <= 0) popups.splice(i, 1)
      }
    },
    draw(ctx: CanvasRenderingContext2D, fontFamily: string) {
      for (const d of bits) {
        ctx.globalAlpha = Math.max(d.life, 0)
        ctx.fillStyle = d.color
        ctx.fillRect(d.x, d.y, 1, 1)
      }
      ctx.fillStyle = VOLT
      ctx.font = `700 5px ${fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const p of popups) {
        ctx.globalAlpha = Math.min(1, p.life)
        ctx.fillText(p.text, p.x, p.y)
      }
      ctx.globalAlpha = 1
    },
  }
}

/** Reports a snapshot only when something in it changed. */
export function createReporter(onChange: (s: GameSnapshot) => void) {
  let last = ''
  return (snap: GameSnapshot) => {
    const key = JSON.stringify(snap)
    if (key !== last) {
      last = key
      onChange(snap)
    }
  }
}

const NONE: Record<GameKey, boolean> = { left: false, right: false, up: false, down: false, fire: false }

/** This frame's key presses, minus the one that started the game. */
export function createEdges() {
  let swallowed = false
  return {
    read(input: GameInput) {
      if (swallowed) {
        swallowed = false
        return NONE
      }
      return input.pressed
    },
    /** Drop the presses waiting for the next update, so the key that started a game doesn't also act in it. */
    swallow() {
      swallowed = true
    },
  }
}
