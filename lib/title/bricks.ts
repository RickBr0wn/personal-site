// A brick breaker for the title arcade: a paddle, a ball and a wall that comes back tougher
// each time it is cleared. Same logical screen and conventions as invaders.ts.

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
const ROWS = 7
const BRICK_W = 18
const BRICK_H = 6
const GAP = 1
const WALL_X = (ARCADE_W - (COLS * BRICK_W + (COLS - 1) * GAP)) / 2
const WALL_Y = 34

const PADDLE_Y = ARCADE_H - 16
const PADDLE_H = 3
const PADDLE_SPEED = 150
const BALL = 2
/** Steepest bounce off the paddle's edge, measured from straight up. */
const MAX_ANGLE = (62 * Math.PI) / 180
/** Ball left on the paddle launches itself after this long, so touch players aren't stuck. */
const AUTO_LAUNCH = 2.5

type Brick = { x: number; y: number; hits: number; tough: boolean; points: number; flash: number }

/** Which cells hold a brick on a given wall: full, then a few patterns, then round again. */
function pattern(level: number, row: number, col: number) {
  switch ((level - 1) % 4) {
    case 1:
      return (row + col) % 2 === 0 || row < 2
    case 2: {
      // An arch: narrower towards the bottom.
      const inset = Math.max(0, row - 2)
      return col >= inset && col < COLS - inset
    }
    case 3:
      return col !== 2 && col !== 7
    default:
      return true
  }
}

export function createBricks({ fontFamily, hiScore, onHiScore, onChange, calm, sfx = () => {} }: GameOptions): ArcadeGame {
  let state: GameState = 'ready'
  let score = 0
  let hi = hiScore
  let lives = 3
  let level = 1
  let time = 0
  let stateTime = 0

  let bricks: Brick[] = []
  let paddleX = ARCADE_W / 2
  let ball = { x: ARCADE_W / 2, y: PADDLE_Y - BALL, vx: 0, vy: 0, speed: 0 }
  let stuck = true
  let stuckFor = 0
  const fx = createEffects()
  const edges = createEdges()
  const reporter = createReporter(onChange)
  const report = () => reporter({ state, score, hi, lives, level })

  const paddleW = () => (level >= 4 ? 24 : 30)
  const baseSpeed = () => Math.min(165, 100 + (level - 1) * 9)

  const buildWall = () => {
    bricks = []
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (!pattern(level, row, col)) continue
        // From the second wall on, the top row takes two hits.
        const tough = level > 1 && row === 0
        bricks.push({
          x: WALL_X + col * (BRICK_W + GAP),
          y: WALL_Y + row * (BRICK_H + GAP),
          hits: tough ? 2 : 1,
          tough,
          points: (ROWS - row) * 5 + (tough ? 20 : 0),
          flash: 0,
        })
      }
    }
  }

  const stick = () => {
    stuck = true
    stuckFor = 0
    ball = { x: paddleX, y: PADDLE_Y - BALL, vx: 0, vy: 0, speed: baseSpeed() }
  }

  const launch = () => {
    if (!stuck) return
    stuck = false
    // Off at a slight angle, away from the nearer wall.
    const angle = (paddleX < ARCADE_W / 2 ? 1 : -1) * (0.25 + Math.random() * 0.25)
    ball.vx = Math.sin(angle) * ball.speed
    ball.vy = -Math.cos(angle) * ball.speed
  }

  const reset = () => {
    score = 0
    lives = 3
    level = 1
    paddleX = ARCADE_W / 2
    buildWall()
    stick()
  }

  reset()
  // The attract screen plays itself.
  launch()

  const addScore = (points: number) => {
    score += points
    if (score > hi) {
      hi = score
      onHiScore(hi)
    }
  }

  const press = () => {
    if (state === 'ready' || (state === 'over' && stateTime > 1)) {
      reset()
      state = 'playing'
      stateTime = 0
      edges.swallow()
      sfx('start')
    }
    report()
  }

  const overlaps = (b: Brick) =>
    ball.x + BALL / 2 > b.x && ball.x - BALL / 2 < b.x + BRICK_W && ball.y + BALL / 2 > b.y && ball.y - BALL / 2 < b.y + BRICK_H

  const hitBrick = (b: Brick, scoring: boolean) => {
    b.hits--
    b.flash = 0.15
    if (b.hits > 0) {
      sfx('bounce')
      return
    }
    sfx('brick')
    fx.burst(b.x, b.y, BRICK_W, BRICK_H, b.tough ? BONE : VOLT, ball.vx)
    if (scoring) {
      addScore(b.points)
      if (b.tough) fx.popup(b.x + BRICK_W / 2, b.y, String(b.points))
    }
  }

  /** Moves the ball one small step along one axis and bounces it off whatever it meets. */
  const stepAxis = (axis: 'x' | 'y', d: number, scoring: boolean) => {
    ball[axis] += d
    const half = BALL / 2
    if (axis === 'x' && (ball.x < half || ball.x > ARCADE_W - half)) {
      ball.x = Math.max(half, Math.min(ARCADE_W - half, ball.x))
      ball.vx = -ball.vx
      sfx('bounce')
      return
    }
    if (axis === 'y' && ball.y < half + 2) {
      ball.y = half + 2
      ball.vy = Math.abs(ball.vy)
      sfx('bounce')
      return
    }
    const hit = bricks.find(b => b.hits > 0 && overlaps(b))
    if (hit) {
      ball[axis] -= d
      if (axis === 'x') ball.vx = -ball.vx
      else ball.vy = -ball.vy
      hitBrick(hit, scoring)
    }
  }

  const bounceOffPaddle = () => {
    const w = paddleW()
    if (ball.vy <= 0) return
    if (ball.y + BALL / 2 < PADDLE_Y || ball.y - BALL / 2 > PADDLE_Y + PADDLE_H) return
    if (Math.abs(ball.x - paddleX) > w / 2 + BALL / 2) return
    // Where it lands on the paddle sets the angle: the edges send it out wide.
    const offset = Math.max(-1, Math.min(1, (ball.x - paddleX) / (w / 2)))
    ball.speed = Math.min(baseSpeed() + 40, ball.speed + 1.5)
    const angle = offset * MAX_ANGLE
    ball.vx = Math.sin(angle) * ball.speed
    ball.vy = -Math.cos(angle) * ball.speed
    ball.y = PADDLE_Y - BALL / 2
    sfx('bounce')
  }

  const moveBall = (dt: number, scoring: boolean) => {
    const dist = Math.hypot(ball.vx, ball.vy) * dt
    const steps = Math.max(1, Math.ceil(dist / 1.5))
    for (let i = 0; i < steps; i++) {
      stepAxis('x', (ball.vx * dt) / steps, scoring)
      stepAxis('y', (ball.vy * dt) / steps, scoring)
      bounceOffPaddle()
    }
  }

  const update = (dt: number, input: GameInput) => {
    time += dt
    stateTime += dt
    const pressed = edges.read(input)
    const half = paddleW() / 2

    if (state === 'ready' || state === 'over') {
      if (!calm) {
        // The paddle chases the ball, a little behind, so the demo misses now and then.
        const gap = ball.x - paddleX
        paddleX += Math.sign(gap) * Math.min(Math.abs(gap), PADDLE_SPEED * 0.8 * dt)
        paddleX = Math.max(half, Math.min(ARCADE_W - half, paddleX))
        moveBall(dt, false)
        if (ball.y > ARCADE_H + 4) {
          stick()
          launch()
        }
        if (bricks.every(b => b.hits <= 0)) buildWall()
      }
    }

    if (state === 'dying' && stateTime > 1.1) {
      if (lives <= 0) {
        state = 'over'
        stateTime = 0
        sfx('over')
        stick()
        launch()
      } else {
        state = 'playing'
        stick()
      }
    }

    if (state === 'playing') {
      let move = (input.right ? 1 : 0) - (input.left ? 1 : 0)
      if (input.pointer) {
        const gap = input.pointer.x - paddleX
        move = Math.abs(gap) < 1 ? 0 : Math.sign(gap) * Math.min(1, Math.abs(gap) / 6)
      }
      paddleX = Math.max(half, Math.min(ARCADE_W - half, paddleX + move * PADDLE_SPEED * dt))

      if (stuck) {
        ball.x = paddleX
        stuckFor += dt
        if (pressed.fire || stuckFor > AUTO_LAUNCH) launch()
      } else {
        moveBall(dt, true)
        if (ball.y > ARCADE_H + 4) {
          fx.burst(paddleX - half, PADDLE_Y, paddleW(), PADDLE_H)
          lives--
          state = 'dying'
          stateTime = 0
          sfx('die')
        }
      }

      if (bricks.every(b => b.hits <= 0)) {
        level++
        sfx('level')
        buildWall()
        stick()
      }
    }

    for (const b of bricks) b.flash = Math.max(0, b.flash - dt)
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

    ctx.save()
    ctx.shadowColor = VOLT
    ctx.shadowBlur = 4
    for (const b of bricks) {
      if (b.hits <= 0) continue
      const row = Math.round((b.y - WALL_Y) / (BRICK_H + GAP))
      if (b.flash > 0) {
        ctx.fillStyle = BONE
        ctx.globalAlpha = 1
        ctx.fillRect(b.x, b.y, BRICK_W, BRICK_H)
      } else if (b.tough && b.hits > 1) {
        // Tough bricks: a bone frame with a volt core, until the first hit cracks them.
        ctx.globalAlpha = 1
        ctx.fillStyle = BONE
        ctx.fillRect(b.x, b.y, BRICK_W, BRICK_H)
        ctx.fillStyle = VOLT
        ctx.fillRect(b.x + 2, b.y + 2, BRICK_W - 4, BRICK_H - 4)
      } else {
        // Lower rows dim a little, so the wall reads as rows.
        ctx.globalAlpha = 1 - row * 0.07
        ctx.fillStyle = VOLT
        ctx.fillRect(b.x, b.y, BRICK_W, BRICK_H)
        ctx.fillStyle = '#0b0b0d'
        ctx.globalAlpha = 0.35
        ctx.fillRect(b.x, b.y + BRICK_H - 1, BRICK_W, 1)
      }
    }
    ctx.globalAlpha = 1

    if (state !== 'dying') {
      ctx.fillStyle = VOLT
      const w = paddleW()
      ctx.fillRect(Math.round(paddleX - w / 2), PADDLE_Y, w, PADDLE_H)
      ctx.fillStyle = BONE
      ctx.fillRect(Math.round(paddleX - w / 2) + 2, PADDLE_Y, w - 4, 1)
    }

    if (state !== 'dying') {
      ctx.fillStyle = BONE
      ctx.shadowColor = BONE
      ctx.fillRect(ball.x - BALL / 2, ball.y - BALL / 2, BALL, BALL)
    }
    ctx.restore()

    // A dotted launch guide while the ball waits on the paddle.
    if (state === 'playing' && stuck && Math.floor(time * 3) % 2 === 0) {
      ctx.fillStyle = BONE
      ctx.globalAlpha = 0.4
      for (let i = 1; i <= 4; i++) ctx.fillRect(ball.x - 0.5, ball.y - 3 - i * 5, 1, 2)
      ctx.globalAlpha = 1
    }

    fx.draw(ctx, fontFamily)
    ctx.restore()
  }

  return {
    update,
    draw,
    press,
    tap: launch,
    get state() {
      return state
    },
  }
}
