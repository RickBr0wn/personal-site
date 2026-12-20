// A snake for the title arcade: eat to grow, don't hit the walls or yourself, and every five
// bites it speeds up. Same logical screen and conventions as invaders.ts. The attract screen
// steers itself toward the food, checking it won't box itself in.

import {
  ARCADE_H,
  ARCADE_W,
  BONE,
  VOLT,
  createEdges,
  createEffects,
  createReporter,
  type ArcadeGame,
  type GameInput,
  type GameOptions,
  type GameState,
} from './arcadeGame'

const CELL = 10
const COLS = 20
const ROWS = 24
const FIELD_X = (ARCADE_W - COLS * CELL) / 2
const FIELD_Y = (ARCADE_H - ROWS * CELL) / 2
const START_LENGTH = 4
const PER_LEVEL = 5

type Point = { x: number; y: number }
const DIRS: Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
]

export function createSnake({ fontFamily, hiScore, onHiScore, onChange, calm, sfx = () => {} }: GameOptions): ArcadeGame {
  let state: GameState = 'ready'
  let score = 0
  let hi = hiScore
  let level = 1
  let eaten = 0
  let time = 0
  let stateTime = 0

  let body: Point[] = []
  let dir: Point = DIRS[0]
  let queue: Point[] = []
  let food: Point = { x: 0, y: 0 }
  let tickIn = 0
  let grow = 0

  const fx = createEffects()
  const edges = createEdges()
  const reporter = createReporter(onChange)
  const report = () => reporter({ state, score, hi, lives: 0, level })

  const occupied = (p: Point, skipTail = false) => {
    const n = skipTail && !grow ? body.length - 1 : body.length
    for (let i = 0; i < n; i++) if (body[i].x === p.x && body[i].y === p.y) return true
    return false
  }
  const inside = (p: Point) => p.x >= 0 && p.x < COLS && p.y >= 0 && p.y < ROWS

  const placeFood = () => {
    const free: Point[] = []
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!occupied({ x, y })) free.push({ x, y })
    food = free[Math.floor(Math.random() * free.length)] ?? { x: 0, y: 0 }
  }

  /** A fresh snake and food, leaving the score alone (the game over screen still shows it). */
  const respawn = () => {
    const y = Math.floor(ROWS / 2)
    body = Array.from({ length: START_LENGTH }, (_, i) => ({ x: Math.floor(COLS / 3) - i, y }))
    dir = DIRS[0]
    queue = []
    grow = 0
    tickIn = 0.3
    placeFood()
  }

  const reset = () => {
    score = 0
    level = 1
    eaten = 0
    respawn()
  }

  reset()
  let demoStarted = true

  const addScore = (points: number) => {
    if (state !== 'playing') return
    score += points
    if (score > hi) {
      hi = score
      onHiScore(hi)
    }
  }

  const press = () => {
    if (state === 'ready' || (state === 'over' && stateTime > 1)) {
      state = 'playing'
      reset()
      stateTime = 0
      edges.swallow()
      sfx('start')
    }
    report()
  }

  /** Queues a turn, ignoring reversals and repeats of the last queued heading. */
  const steer = (d: Point) => {
    const last = queue[queue.length - 1] ?? dir
    if ((d.x === -last.x && d.y === -last.y) || (d.x === last.x && d.y === last.y)) return
    if (queue.length < 2) queue.push(d)
  }

  /** Cells reachable from p, counted up to a cap: enough to tell a trap from open space. */
  const room = (p: Point, cap: number) => {
    const seen = new Set<number>([p.y * COLS + p.x])
    const stack = [p]
    while (stack.length && seen.size < cap) {
      const q = stack.pop()!
      for (const d of DIRS) {
        const n = { x: q.x + d.x, y: q.y + d.y }
        const key = n.y * COLS + n.x
        if (!inside(n) || seen.has(key) || occupied(n, true)) continue
        seen.add(key)
        stack.push(n)
      }
    }
    return seen.size
  }

  const autopilot = () => {
    const head = body[0]
    let best: { d: Point; score: number } | null = null
    for (const d of DIRS) {
      if (d.x === -dir.x && d.y === -dir.y) continue
      const n = { x: head.x + d.x, y: head.y + d.y }
      if (!inside(n) || occupied(n, true)) continue
      const space = room(n, body.length + 8)
      const dist = Math.abs(n.x - food.x) + Math.abs(n.y - food.y)
      const s = (space >= body.length + 8 ? 1000 : space * 10) - dist + Math.random() * 0.5
      if (!best || s > best.score) best = { d, score: s }
    }
    if (best) dir = best.d
  }

  const die = () => {
    body.forEach((p, i) =>
      fx.burst(FIELD_X + p.x * CELL + 3, FIELD_Y + p.y * CELL + 3, 3, 3, i === 0 ? BONE : VOLT),
    )
    if (state === 'playing') {
      state = 'dying'
      stateTime = 0
      sfx('die')
    } else {
      respawn()
    }
  }

  const tick = () => {
    if (state === 'playing') {
      if (queue.length) dir = queue.shift()!
    } else {
      autopilot()
    }
    const head = { x: body[0].x + dir.x, y: body[0].y + dir.y }
    if (!inside(head) || occupied(head, true)) {
      die()
      return
    }
    body.unshift(head)
    if (grow > 0) grow--
    else body.pop()

    if (head.x === food.x && head.y === food.y) {
      grow += 2
      addScore(10 * level)
      if (state === 'playing') {
        const was = level
        eaten++
        level = 1 + Math.floor(eaten / PER_LEVEL)
        sfx(level > was ? 'level' : 'eat')
      }
      const cx = FIELD_X + food.x * CELL + CELL / 2
      const cy = FIELD_Y + food.y * CELL + CELL / 2
      for (let k = 0; k < 10; k++) fx.bit(cx, cy, (Math.random() - 0.5) * 90, -30 - Math.random() * 60, k % 3 ? VOLT : BONE)
      placeFood()
    }
  }

  const interval = () => (state === 'playing' ? Math.max(0.05, 0.13 * Math.pow(0.9, level - 1)) : 0.07)

  const update = (dt: number, input: GameInput) => {
    time += dt
    stateTime += dt
    const pressed = edges.read(input)

    if (state === 'dying' && stateTime > 1) {
      state = 'over'
      stateTime = 0
      sfx('over')
      demoStarted = false
    }

    if (state === 'playing') {
      if (pressed.up) steer(DIRS[3])
      if (pressed.down) steer(DIRS[2])
      if (pressed.left) steer(DIRS[1])
      if (pressed.right) steer(DIRS[0])
    }

    const moving = state === 'playing' || (!calm && (state === 'ready' || (state === 'over' && stateTime > 0.8)))
    if (moving) {
      if (!demoStarted) {
        demoStarted = true
        respawn()
      }
      tickIn -= dt
      while (tickIn <= 0) {
        tickIn += interval()
        tick()
        if (state === 'dying') break
      }
    }

    fx.update(dt)
    report()
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, ARCADE_W, ARCADE_H)
    ctx.clip()
    ctx.fillStyle = '#0b0b0d'
    ctx.fillRect(0, 0, ARCADE_W, ARCADE_H)

    ctx.strokeStyle = BONE
    ctx.globalAlpha = 0.15
    ctx.lineWidth = 1
    ctx.strokeRect(FIELD_X + 0.5, FIELD_Y + 0.5, COLS * CELL - 1, ROWS * CELL - 1)
    ctx.fillStyle = BONE
    ctx.globalAlpha = 0.06
    for (let y = 1; y < ROWS; y++) {
      for (let x = 1; x < COLS; x++) ctx.fillRect(FIELD_X + x * CELL - 0.5, FIELD_Y + y * CELL - 0.5, 1, 1)
    }
    ctx.globalAlpha = 1

    // Food: a small diamond that pulses.
    const pulse = calm ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(time * 5))
    const fx0 = FIELD_X + food.x * CELL
    const fy0 = FIELD_Y + food.y * CELL
    ctx.fillStyle = BONE
    ctx.globalAlpha = pulse
    ctx.fillRect(fx0 + 4, fy0 + 2, 2, 6)
    ctx.fillRect(fx0 + 2, fy0 + 4, 6, 2)
    ctx.globalAlpha = 1

    if (state !== 'dying' && (state !== 'over' || demoStarted)) {
      ctx.save()
      ctx.shadowColor = VOLT
      ctx.shadowBlur = 4
      ctx.fillStyle = VOLT
      body.forEach((p, i) => {
        const x = FIELD_X + p.x * CELL
        const y = FIELD_Y + p.y * CELL
        ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2)
        // Bridge the gap to the next segment, so the body reads as one line.
        const n = body[i + 1]
        if (n) {
          const bx = FIELD_X + Math.min(p.x, n.x) * CELL
          const by = FIELD_Y + Math.min(p.y, n.y) * CELL
          if (n.x !== p.x) ctx.fillRect(bx + 1, by + 1, CELL * 2 - 2, CELL - 2)
          else ctx.fillRect(bx + 1, by + 1, CELL - 2, CELL * 2 - 2)
        }
      })
      ctx.restore()
      // Head: a bone face with two dark eyes looking where it's going.
      const h = body[0]
      const hx = FIELD_X + h.x * CELL
      const hy = FIELD_Y + h.y * CELL
      ctx.fillStyle = BONE
      ctx.fillRect(hx + 1, hy + 1, CELL - 2, CELL - 2)
      ctx.fillStyle = '#0b0b0d'
      const ex = dir.x === 0 ? [3, 6] : [dir.x > 0 ? 6 : 3, dir.x > 0 ? 6 : 3]
      const ey = dir.y === 0 ? [3, 6] : [dir.y > 0 ? 6 : 3, dir.y > 0 ? 6 : 3]
      ctx.fillRect(hx + ex[0], hy + ey[0], 1, 1)
      ctx.fillRect(hx + ex[1], hy + ey[1], 1, 1)
    }

    fx.draw(ctx, fontFamily)
    ctx.restore()
  }

  const tap = (x: number, y: number) => {
    const head = body[0]
    const dx = x - (FIELD_X + head.x * CELL + CELL / 2)
    const dy = y - (FIELD_Y + head.y * CELL + CELL / 2)
    const last = queue[queue.length - 1] ?? dir
    // Turn across the current heading, toward the tap.
    if (last.x !== 0) steer(dy < 0 ? DIRS[3] : DIRS[2])
    else steer(dx < 0 ? DIRS[1] : DIRS[0])
  }

  return {
    update,
    draw,
    press,
    tap,
    get state() {
      return state
    },
  }
}
