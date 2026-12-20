// A falling-block stacker for the title arcade: fill a row to clear it, and the drop speeds up
// every ten rows. Same logical screen and conventions as invaders.ts. The attract screen plays
// itself with a small placement search (best spot by height, holes and bumpiness).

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

const COLS = 10
const ROWS = 20
const CELL = 11
const WELL_X = 12
const WELL_Y = (ARCADE_H - ROWS * CELL) / 2
const SIDE_X = WELL_X + COLS * CELL + 14
const PREVIEW_CELL = 7

/** Held left or right: first repeat after this delay, then one move every REPEAT seconds. */
const DELAY = 0.16
const REPEAT = 0.05
const LOCK_DELAY = 0.45
/** Moves that may restart the lock timer, so a piece can't be spun on the floor forever. */
const LOCK_RESETS = 15
const CLEAR_TIME = 0.3
const LINE_POINTS = [0, 100, 300, 500, 800]

const SHAPES = [
  ['....', '####', '....', '....'],
  ['##', '##'],
  ['.#.', '###', '...'],
  ['.##', '##.', '...'],
  ['##.', '.##', '...'],
  ['#..', '###', '...'],
  ['..#', '###', '...'],
].map(rows => rows.map(r => [...r].map(c => c === '#')))

type Cells = boolean[][]
type Piece = { cells: Cells; x: number; y: number }

const rotate = (cells: Cells): Cells => cells.map((row, r) => row.map((_, c) => cells[cells.length - 1 - c][r]))

export function createStack({ fontFamily, hiScore, onHiScore, onChange, calm, sfx = () => {} }: GameOptions): ArcadeGame {
  let state: GameState = 'ready'
  let score = 0
  let hi = hiScore
  let lines = 0
  let level = 1
  let time = 0
  let stateTime = 0

  let grid: boolean[][] = []
  let bag: number[] = []
  let piece: Piece = { cells: SHAPES[0], x: 0, y: 0 }
  let next = 0
  let fall = 0
  let lockFor = 0
  let lockResets = 0
  let held = { dir: 0, for: 0, repeat: 0 }
  let clearing: number[] = []
  let clearFor = 0
  // Attract-screen autopilot: where the demo wants this piece to go.
  let goal = { turns: 0, x: 0 }
  let demoIn = 0

  const fx = createEffects()
  const edges = createEdges()
  const reporter = createReporter(onChange)
  const report = () => reporter({ state, score, hi, lives: 0, level })

  const draw7 = () => {
    if (!bag.length) {
      bag = [0, 1, 2, 3, 4, 5, 6]
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[bag[i], bag[j]] = [bag[j], bag[i]]
      }
    }
    return bag.pop()!
  }

  const fits = (cells: Cells, x: number, y: number, g = grid) => {
    for (let r = 0; r < cells.length; r++) {
      for (let c = 0; c < cells[r].length; c++) {
        if (!cells[r][c]) continue
        const gx = x + c
        const gy = y + r
        if (gx < 0 || gx >= COLS || gy >= ROWS) return false
        if (gy >= 0 && g[gy][gx]) return false
      }
    }
    return true
  }

  const dropY = (cells: Cells, x: number, y: number, g = grid) => {
    while (fits(cells, x, y + 1, g)) y++
    return y
  }

  /** Scores where a piece would land: lower and flatter with fewer holes is better. */
  const judge = (cells: Cells, x: number) => {
    if (!fits(cells, x, 0)) return -Infinity
    const y = dropY(cells, x, 0)
    const g = grid.map(row => [...row])
    cells.forEach((row, r) => row.forEach((on, c) => on && y + r >= 0 && (g[y + r][x + c] = true)))
    const full = g.filter(row => row.every(Boolean)).length
    const heights = Array.from({ length: COLS }, (_, c) => {
      const top = g.findIndex(row => row[c])
      return top < 0 ? 0 : ROWS - top
    })
    let holes = 0
    for (let c = 0; c < COLS; c++) {
      let roof = false
      for (let r = 0; r < ROWS; r++) {
        if (g[r][c]) roof = true
        else if (roof) holes++
      }
    }
    const bump = heights.slice(1).reduce((s, h, i) => s + Math.abs(h - heights[i]), 0)
    const total = heights.reduce((s, h) => s + h, 0)
    return full * 8 - total * 0.5 - holes * 3.5 - bump * 0.35
  }

  const planDemo = () => {
    let best = { score: -Infinity, turns: 0, x: piece.x }
    let cells = piece.cells
    for (let turns = 0; turns < 4; turns++) {
      for (let x = -2; x < COLS; x++) {
        const s = judge(cells, x) + Math.random() * 0.3
        if (s > best.score) best = { score: s, turns, x }
      }
      cells = rotate(cells)
    }
    goal = { turns: best.turns, x: best.x }
  }

  const spawn = () => {
    const kind = next
    next = draw7()
    const cells = SHAPES[kind]
    // The long piece's top row is empty, so it starts one row higher to show at the top.
    piece = { cells, x: Math.floor((COLS - cells.length) / 2), y: kind === 0 ? -1 : 0 }
    fall = 0
    lockFor = 0
    lockResets = 0
    if (!fits(piece.cells, piece.x, piece.y)) return false
    if (state !== 'playing') planDemo()
    return true
  }

  const emptyGrid = () => Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false))

  const reset = () => {
    score = 0
    lines = 0
    level = 1
    grid = emptyGrid()
    bag = []
    clearing = []
    next = draw7()
    spawn()
  }

  reset()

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
      held = { dir: 0, for: 0, repeat: 0 }
      sfx('start')
    }
    report()
  }

  const shift = (dx: number) => {
    if (!fits(piece.cells, piece.x + dx, piece.y)) return false
    piece.x += dx
    touched()
    sfx('move')
    return true
  }

  const turn = () => {
    const cells = rotate(piece.cells)
    // Simple kicks: try in place, then nudged sideways, then up one.
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
      if (fits(cells, piece.x + dx, piece.y + dy)) {
        piece = { cells, x: piece.x + dx, y: piece.y + dy }
        touched()
        sfx('turn')
        return true
      }
    }
    return false
  }

  // A move on the floor buys the piece a little more time before it locks.
  const touched = () => {
    if (lockFor > 0 && lockResets < LOCK_RESETS) {
      lockFor = 0
      lockResets++
    }
  }

  const lock = () => {
    piece.cells.forEach((row, r) =>
      row.forEach((on, c) => {
        if (on && piece.y + r >= 0) grid[piece.y + r][piece.x + c] = true
      }),
    )
    clearing = grid.map((row, r) => (row.every(Boolean) ? r : -1)).filter(r => r >= 0)
    if (clearing.length) {
      clearFor = CLEAR_TIME
      addScore(LINE_POINTS[clearing.length] * level)
      if (state === 'playing') {
        const was = level
        lines += clearing.length
        level = 1 + Math.floor(lines / 10)
        sfx(level > was ? 'level' : 'bonus')
      }
      for (const r of clearing) {
        for (let c = 0; c < COLS; c++) {
          const x = WELL_X + c * CELL + CELL / 2
          const y = WELL_Y + r * CELL + CELL / 2
          for (let k = 0; k < 3; k++) {
            fx.bit(x, y, (Math.random() - 0.5) * 120, -40 - Math.random() * 70, k ? VOLT : BONE)
          }
        }
      }
      if (clearing.length >= 4) fx.popup(WELL_X + (COLS * CELL) / 2, WELL_Y + clearing[0] * CELL, 'STACKED')
    } else {
      sfx('drop')
      if (!spawn()) topOut()
    }
  }

  const topOut = () => {
    if (state === 'playing') {
      state = 'over'
      stateTime = 0
      sfx('over')
    } else {
      // The demo just starts again.
      grid = emptyGrid()
      spawn()
    }
  }

  const hardDrop = () => {
    const y = dropY(piece.cells, piece.x, piece.y)
    addScore((y - piece.y) * 2)
    piece.y = y
    lock()
  }

  const gravity = () => (state === 'playing' ? Math.max(0.05, 0.8 * Math.pow(0.82, level - 1)) : 0.06)

  const update = (dt: number, input: GameInput) => {
    time += dt
    stateTime += dt
    const pressed = edges.read(input)

    if (clearing.length) {
      clearFor -= dt
      if (clearFor <= 0) {
        grid = grid.filter((_, r) => !clearing.includes(r))
        while (grid.length < ROWS) grid.unshift(Array<boolean>(COLS).fill(false))
        clearing = []
        if (!spawn()) topOut()
      }
    } else if (state === 'playing') {
      if (pressed.up) turn()
      if (pressed.fire) {
        hardDrop()
      } else {
        // Left and right: one move on the press, then auto-repeat while held.
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)
        if (dir !== held.dir) held = { dir, for: 0, repeat: 0 }
        // The press itself moves once, even a tap too quick to show as held.
        if (pressed.left) shift(-1)
        if (pressed.right) shift(1)
        if (dir) {
          held.for += dt
          if (held.for > DELAY) {
            held.repeat += dt
            while (held.repeat >= REPEAT) {
              held.repeat -= REPEAT
              shift(dir)
            }
          }
        }
        fallStep(dt, input.down)
      }
    } else if (state === 'ready' || state === 'over') {
      if (!calm && (state === 'ready' || stateTime > 0.6)) {
        // Autopilot: turn, then slide, then let it fall.
        demoIn -= dt
        if (demoIn <= 0) {
          demoIn = 0.07
          if (goal.turns > 0) {
            if (turn()) goal.turns--
            else goal.turns = 0
          } else if (goal.x !== piece.x) {
            if (!shift(Math.sign(goal.x - piece.x))) goal.x = piece.x
          }
        }
        fallStep(dt, false)
      }
    }

    fx.update(dt)
    report()
  }

  const fallStep = (dt: number, soft: boolean) => {
    const interval = soft ? Math.min(gravity(), 0.035) : gravity()
    if (fits(piece.cells, piece.x, piece.y + 1)) {
      lockFor = 0
      fall += dt
      while (fall >= interval && fits(piece.cells, piece.x, piece.y + 1)) {
        fall -= interval
        piece.y++
        if (soft) addScore(1)
      }
    } else {
      fall = 0
      lockFor += dt
      if (lockFor >= LOCK_DELAY) lock()
    }
  }

  const cell = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    ctx.fillRect(x + 0.5, y + 0.5, size - 1, size - 1)
  }

  const label = (ctx: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, color: string, alpha = 1) => {
    ctx.font = `700 ${px}px ${fontFamily}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillStyle = color
    ctx.globalAlpha = alpha
    ctx.fillText(s, x, y)
    ctx.globalAlpha = 1
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, ARCADE_W, ARCADE_H)
    ctx.clip()
    ctx.fillStyle = '#0b0b0d'
    ctx.fillRect(0, 0, ARCADE_W, ARCADE_H)

    // The well: a faint frame and dots on the cell corners.
    ctx.strokeStyle = BONE
    ctx.globalAlpha = 0.15
    ctx.lineWidth = 1
    ctx.strokeRect(WELL_X - 1.5, WELL_Y - 1.5, COLS * CELL + 3, ROWS * CELL + 3)
    ctx.fillStyle = BONE
    ctx.globalAlpha = 0.07
    for (let r = 1; r < ROWS; r++) {
      for (let c = 1; c < COLS; c++) ctx.fillRect(WELL_X + c * CELL - 0.5, WELL_Y + r * CELL - 0.5, 1, 1)
    }
    ctx.globalAlpha = 1

    const flash = clearing.length && Math.floor(clearFor * 20) % 2 === 0
    for (let r = 0; r < ROWS; r++) {
      const clearingRow = clearing.includes(r)
      for (let c = 0; c < COLS; c++) {
        if (!grid[r][c]) continue
        ctx.fillStyle = clearingRow && flash ? BONE : VOLT
        ctx.globalAlpha = clearingRow ? 1 : 0.7
        cell(ctx, WELL_X + c * CELL, WELL_Y + r * CELL, CELL)
      }
    }
    ctx.globalAlpha = 1

    if (!clearing.length && state !== 'over') {
      // Ghost: where the piece would land.
      if (state === 'playing') {
        const gy = dropY(piece.cells, piece.x, piece.y)
        ctx.strokeStyle = BONE
        ctx.globalAlpha = 0.25
        piece.cells.forEach((row, r) =>
          row.forEach((on, c) => {
            if (on && gy + r >= 0) ctx.strokeRect(WELL_X + (piece.x + c) * CELL + 1, WELL_Y + (gy + r) * CELL + 1, CELL - 2, CELL - 2)
          }),
        )
        ctx.globalAlpha = 1
      }
      ctx.save()
      ctx.shadowColor = VOLT
      ctx.shadowBlur = 4
      ctx.fillStyle = VOLT
      piece.cells.forEach((row, r) =>
        row.forEach((on, c) => {
          if (on && piece.y + r >= 0) cell(ctx, WELL_X + (piece.x + c) * CELL, WELL_Y + (piece.y + r) * CELL, CELL)
        }),
      )
      ctx.restore()
      // A bone highlight on the falling piece's top edges.
      ctx.fillStyle = BONE
      piece.cells.forEach((row, r) =>
        row.forEach((on, c) => {
          if (on && piece.y + r >= 0) ctx.fillRect(WELL_X + (piece.x + c) * CELL + 1.5, WELL_Y + (piece.y + r) * CELL + 1.5, CELL - 3, 1)
        }),
      )
    }

    // Side panel: what comes next, and rows cleared.
    label(ctx, 'NEXT', SIDE_X, WELL_Y + 2, 5, BONE, 0.5)
    const shape = SHAPES[next]
    const used = shape.filter(row => row.some(Boolean))
    const width = Math.max(...used.map(row => row.lastIndexOf(true) + 1)) - Math.min(...used.map(row => row.indexOf(true)))
    const firstCol = Math.min(...used.map(row => row.indexOf(true)))
    ctx.fillStyle = VOLT
    const px = SIDE_X + (4 - width) * (PREVIEW_CELL / 2)
    used.forEach((row, r) =>
      row.forEach((on, c) => {
        if (on) cell(ctx, px + (c - firstCol) * PREVIEW_CELL, WELL_Y + 14 + r * PREVIEW_CELL, PREVIEW_CELL)
      }),
    )
    label(ctx, 'ROWS', SIDE_X, WELL_Y + 44, 5, BONE, 0.5)
    label(ctx, String(lines).padStart(3, '0'), SIDE_X, WELL_Y + 53, 10, VOLT)

    fx.draw(ctx, fontFamily)
    ctx.restore()
  }

  const tap = (x: number, y: number) => {
    if (clearing.length) return
    if (x < ARCADE_W / 3) shift(-1)
    else if (x > (ARCADE_W * 2) / 3) shift(1)
    else if (y > ARCADE_H * 0.6) hardDrop()
    else turn()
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
