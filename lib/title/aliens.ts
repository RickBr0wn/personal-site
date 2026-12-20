// Pixel-art alien ships for the title screen: they cross the screen on a sine
// wave and blow up into pixel debris when clicked. Drawn on the same 2D canvas
// as the streak field, so everything here is plain data plus draw calls.

// '#' = hull, 'o' = lights (they blink), '.' = empty.
const SPRITES = {
  saucer: [
    '...ooooo...',
    '..ooooooo..',
    '.#########.',
    '###o#o#o###',
    '.#########.',
    '..#.....#..',
  ],
  scout: [
    '....#....',
    '...###...',
    '..##o##..',
    '#########',
    '..##.##..',
    '.#.....#.',
  ],
} as const

type Kind = keyof typeof SPRITES

const POINTS: Record<Kind, number> = { saucer: 100, scout: 150 }
const PIXEL = 4
const MAX_ALIVE = 3
const HIT_PADDING = 10 // forgiving hitbox, small targets are no fun to miss

const VOLT = '#d4ff3a'
const BONE = '#f2f1ec'

type Alien = {
  kind: Kind
  x: number
  y: number
  baseY: number
  vx: number
  amp: number
  freq: number
  phase: number
}

type Debris = { x: number; y: number; vx: number; vy: number; life: number; color: string }
type Popup = { x: number; y: number; text: string; life: number }

function spriteSize(kind: Kind) {
  const rows = SPRITES[kind]
  return { w: rows[0].length * PIXEL, h: rows.length * PIXEL }
}

export function createAlienSystem(fontFamily: string) {
  const aliens: Alien[] = []
  const debris: Debris[] = []
  const popups: Popup[] = []
  let spawnIn = 1.5 // seconds until the next ship
  let time = 0

  const spawn = (w: number, h: number) => {
    const kind: Kind = Math.random() < 0.65 ? 'saucer' : 'scout'
    const fromLeft = Math.random() < 0.5
    const speed = (kind === 'scout' ? 200 : 130) + Math.random() * 110
    const baseY = h * (0.12 + Math.random() * 0.6)
    aliens.push({
      kind,
      x: fromLeft ? -60 : w + 60,
      y: baseY,
      baseY,
      vx: fromLeft ? speed : -speed,
      amp: 12 + Math.random() * 40,
      freq: 1.2 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
    })
  }

  const update = (dt: number, w: number, h: number) => {
    time += dt
    spawnIn -= dt
    if (spawnIn <= 0) {
      if (aliens.length < MAX_ALIVE) spawn(w, h)
      spawnIn = 2.2 + Math.random() * 2.8
    }

    for (let i = aliens.length - 1; i >= 0; i--) {
      const a = aliens[i]
      a.x += a.vx * dt
      a.y = a.baseY + Math.sin(time * a.freq + a.phase) * a.amp
      if (a.x < -100 || a.x > w + 100) aliens.splice(i, 1)
    }

    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i]
      d.life -= dt * 1.1
      if (d.life <= 0) {
        debris.splice(i, 1)
        continue
      }
      d.vy += 900 * dt // gravity, so the wreck falls instead of floating
      d.vx *= 1 - 1.5 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i]
      p.life -= dt * 1.2
      p.y -= 50 * dt
      if (p.life <= 0) popups.splice(i, 1)
    }
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    const blink = Math.floor(time * 4) % 2 === 0

    ctx.save()
    ctx.shadowColor = VOLT
    ctx.shadowBlur = 10
    for (const a of aliens) {
      const rows = SPRITES[a.kind]
      const { w, h } = spriteSize(a.kind)
      const left = Math.round(a.x - w / 2)
      const top = Math.round(a.y - h / 2)
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          const cell = rows[r][c]
          if (cell === '.') continue
          ctx.fillStyle = cell === 'o' ? (blink ? BONE : VOLT) : VOLT
          ctx.fillRect(left + c * PIXEL, top + r * PIXEL, PIXEL, PIXEL)
        }
      }
    }
    ctx.restore()

    for (const d of debris) {
      ctx.globalAlpha = Math.max(d.life, 0)
      ctx.fillStyle = d.color
      ctx.fillRect(d.x, d.y, PIXEL, PIXEL)
    }
    ctx.globalAlpha = 1

    ctx.font = `700 14px ${fontFamily}`
    ctx.textAlign = 'center'
    for (const p of popups) {
      ctx.globalAlpha = Math.max(p.life, 0)
      ctx.fillStyle = VOLT
      ctx.fillText(p.text, p.x, p.y)
    }
    ctx.globalAlpha = 1
  }

  /** Returns the points scored, or 0 for a miss. */
  const hit = (px: number, py: number): number => {
    for (let i = aliens.length - 1; i >= 0; i--) {
      const a = aliens[i]
      const { w, h } = spriteSize(a.kind)
      if (Math.abs(px - a.x) > w / 2 + HIT_PADDING || Math.abs(py - a.y) > h / 2 + HIT_PADDING) continue

      // Every sprite pixel becomes a piece of debris flying out from the centre.
      const rows = SPRITES[a.kind]
      const left = a.x - w / 2
      const top = a.y - h / 2
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          const cell = rows[r][c]
          if (cell === '.') continue
          const x = left + c * PIXEL
          const y = top + r * PIXEL
          const dx = x - a.x
          const dy = y - a.y
          const v = 2 + Math.random() * 6
          debris.push({
            x,
            y,
            vx: dx * v + a.vx * 0.3,
            vy: dy * v - 200 - Math.random() * 150,
            life: 1,
            color: cell === 'o' ? BONE : VOLT,
          })
        }
      }

      const points = POINTS[a.kind]
      popups.push({ x: a.x, y: a.y - h, text: `+${points}`, life: 1 })
      aliens.splice(i, 1)
      return points
    }
    return 0
  }

  return { update, draw, hit }
}
