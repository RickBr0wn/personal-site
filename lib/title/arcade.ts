// A fixed-screen shooter for the title screen: a marching formation, bombs, shields and a
// bonus ship. Everything runs in its own logical space (ARCADE_W x ARCADE_H units); the
// component scales that to whatever box it is given. Plain data plus canvas draw calls.

export const ARCADE_W = 200
export const ARCADE_H = 260

// '#' = hull, 'o' = lights (they blink), '.' = empty. Scout and saucer match the title's ships.
const SPRITES = {
  scout: ['....#....', '...###...', '..##o##..', '#########', '..##.##..', '.#.....#.'],
  saucer: ['...ooooo...', '..ooooooo..', '.#########.', '###o#o#o###', '.#########.', '..#.....#..'],
  drone: ['..#####..', '.##o#o##.', '#########', '#.#####.#', '.#.....#.', '#.......#'],
  mother: ['....#####....', '..#########..', '.##o##o##o##.', '#############', '..##.....##..'],
  player: ['.....#.....', '....###....', '...#o#o#...', '.#########.', '###########', '#.#.....#.#'],
} as const

type Kind = keyof typeof SPRITES

const VOLT = '#d4ff3a'
const BONE = '#f2f1ec'

const COLS = 8
const ROW_KINDS: Kind[] = ['scout', 'saucer', 'saucer', 'drone', 'drone']
const POINTS: Partial<Record<Kind, number>> = { scout: 30, saucer: 20, drone: 10 }
const CELL_W = 11
const PITCH_X = 16
const PITCH_Y = 13
const STEP_X = 2
const DROP_Y = 6
const MARGIN = 4

const PLAYER_Y = ARCADE_H - 26
const PLAYER_SPEED = 95
const SHOT_SPEED = 250
const BOMB_SPEED = 85
const GROUND_Y = ARCADE_H - 14
const SHIELD_Y = ARCADE_H - 56
const BLOCK = 2

type Invader = { kind: Kind; col: number; row: number; alive: boolean }
type Shot = { x: number; y: number }
type Debris = { x: number; y: number; vx: number; vy: number; life: number; color: string }
type Popup = { x: number; y: number; text: string; life: number }
type Mother = { x: number; vx: number; points: number }
type Shield = { x: number; y: number; cells: boolean[][] }

export type ArcadeState = 'ready' | 'playing' | 'dying' | 'over'

export type ArcadeInput = {
  left: boolean
  right: boolean
  fire: boolean
  /** Logical x the player steers toward (touch and mouse), or null for keys only. */
  targetX: number | null
}

const size = (kind: Kind) => ({ w: SPRITES[kind][0].length, h: SPRITES[kind].length })

function makeShield(cx: number): Shield {
  // 11 x 7 blocks with the top corners cut and an arch underneath.
  const rows = ['..#######..', '.#########.', '###########', '###########', '###########', '###.....###', '##.......##']
  return {
    x: cx - (rows[0].length * BLOCK) / 2,
    y: SHIELD_Y,
    cells: rows.map(r => [...r].map(c => c === '#')),
  }
}

interface ArcadeOptions {
  fontFamily: string
  hiScore: number
  onHiScore: (score: number) => void
  /** Text that tells the player how to start, e.g. PRESS SPACE or TAP TO PLAY. */
  startPrompt: string
  /** Reduced motion: the attract screen holds still and lights don't blink. */
  calm: boolean
}

export function createArcade({ fontFamily, hiScore, onHiScore, startPrompt, calm }: ArcadeOptions) {
  let state: ArcadeState = 'ready'
  let score = 0
  let hi = hiScore
  let lives = 3
  let wave = 1
  let time = 0
  let stateTime = 0
  let bannerTime = 0

  let invaders: Invader[] = []
  let ox = 0
  let oy = 0
  let dir = 1
  let stepIn = 0
  let frame = 0

  let playerX = ARCADE_W / 2
  let shot: Shot | null = null
  let bombs: Shot[] = []
  let bombIn = 1.5
  let mother: Mother | null = null
  let motherIn = 18
  let shields: Shield[] = []
  const debris: Debris[] = []
  const popups: Popup[] = []

  const formation = () => {
    invaders = []
    ROW_KINDS.forEach((kind, row) => {
      for (let col = 0; col < COLS; col++) invaders.push({ kind, col, row, alive: true })
    })
    const width = (COLS - 1) * PITCH_X + CELL_W
    ox = (ARCADE_W - width) / 2
    oy = 30 + Math.min((wave - 1) * 6, 36)
    dir = 1
    stepIn = 0.5
  }

  const reset = () => {
    score = 0
    lives = 3
    wave = 1
    formation()
    shields = [0.22, 0.5, 0.78].map(f => makeShield(ARCADE_W * f))
    playerX = ARCADE_W / 2
    shot = null
    bombs = []
    mother = null
    motherIn = 18
    bombIn = 1.5
  }

  reset()

  // Top-left corner of an invader's cell; narrower sprites sit centred in the cell.
  const invaderBox = (inv: Invader) => {
    const s = size(inv.kind)
    return {
      x: ox + inv.col * PITCH_X + (CELL_W - s.w) / 2,
      y: oy + inv.row * PITCH_Y,
      w: s.w,
      h: s.h,
    }
  }

  const burst = (kind: Kind, x: number, y: number, vx = 0) => {
    const rows = SPRITES[kind]
    const s = size(kind)
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const cell = rows[r][c]
        if (cell === '.') continue
        const dx = c - s.w / 2
        const dy = r - s.h / 2
        const v = 6 + Math.random() * 14
        debris.push({
          x: x + c,
          y: y + r,
          vx: dx * v + vx * 0.3,
          vy: dy * v - 50 - Math.random() * 40,
          life: 1,
          color: cell === 'o' ? BONE : VOLT,
        })
      }
    }
  }

  const addScore = (points: number) => {
    score += points
    if (score > hi) {
      hi = score
      onHiScore(hi)
    }
  }

  // Knocks a small ragged hole into whichever shield block sits under (x, y). True if it hit.
  const chipShield = (x: number, y: number) => {
    for (const s of shields) {
      const c = Math.floor((x - s.x) / BLOCK)
      const r = Math.floor((y - s.y) / BLOCK)
      if (r < 0 || r >= s.cells.length || c < 0 || c >= s.cells[0].length || !s.cells[r][c]) continue
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr
          const cc = c + dc
          if (rr < 0 || rr >= s.cells.length || cc < 0 || cc >= s.cells[0].length) continue
          if ((dr === 0 && dc === 0) || Math.random() < 0.45) s.cells[rr][cc] = false
        }
      }
      return true
    }
    return false
  }

  const killPlayer = () => {
    burst('player', playerX - size('player').w / 2, PLAYER_Y)
    lives--
    shot = null
    state = 'dying'
    stateTime = 0
  }

  /** Space or a tap: starts a game from the attract or game over screens. */
  const press = () => {
    if (state === 'ready' || (state === 'over' && stateTime > 1)) {
      reset()
      state = 'playing'
      stateTime = 0
      bannerTime = 1.2
    }
  }

  const stepFormation = (dt: number, attract: boolean) => {
    const alive = invaders.filter(i => i.alive)
    if (!alive.length) return
    stepIn -= dt
    if (stepIn > 0) return

    // Fewer invaders march faster, and each wave starts quicker than the last. Squaring the
    // fraction left makes the speed-up sharpen as the formation thins: half left steps about
    // twice as often as a full one would suggest, and the last few race.
    const left = invaders.length ? alive.length / invaders.length : 0
    stepIn = (0.012 + 0.55 * left * left) * Math.pow(0.88, wave - 1) * (attract ? 1.4 : 1)
    frame ^= 1

    let minX = Infinity
    let maxX = -Infinity
    for (const inv of alive) {
      const b = invaderBox(inv)
      minX = Math.min(minX, b.x)
      maxX = Math.max(maxX, b.x + b.w)
    }
    if ((dir > 0 && maxX + STEP_X > ARCADE_W - MARGIN) || (dir < 0 && minX - STEP_X < MARGIN)) {
      dir = -dir
      // The attract screen just shuffles side to side and never comes down.
      if (!attract) oy += DROP_Y
    } else {
      ox += dir * STEP_X
    }
  }

  const update = (dt: number, input: ArcadeInput) => {
    time += dt
    stateTime += dt
    bannerTime = Math.max(0, bannerTime - dt)

    if (state === 'ready' || state === 'over') {
      if (!calm) stepFormation(dt, true)
    }

    if (state === 'dying' && stateTime > 1.3) {
      bombs = []
      if (lives <= 0) {
        state = 'over'
        stateTime = 0
      } else {
        state = 'playing'
        playerX = ARCADE_W / 2
      }
    }

    if (state === 'playing') {
      // Player: keys move at a fixed speed; a pointer steers toward its x.
      let move = (input.right ? 1 : 0) - (input.left ? 1 : 0)
      if (input.targetX !== null) {
        const gap = input.targetX - playerX
        move = Math.abs(gap) < 1 ? 0 : Math.sign(gap) * Math.min(1, Math.abs(gap) / 6)
      }
      const half = size('player').w / 2
      playerX = Math.max(MARGIN + half, Math.min(ARCADE_W - MARGIN - half, playerX + move * PLAYER_SPEED * dt))

      // One shot on screen at a time, as in the old cabinets.
      if (input.fire && !shot) shot = { x: playerX, y: PLAYER_Y - 2 }

      stepFormation(dt, false)

      // Bombs drop from the lowest living invader in a random column.
      bombIn -= dt
      if (bombIn <= 0) {
        bombIn = Math.max(0.35, 1.3 - wave * 0.12) * (0.5 + Math.random())
        const cols = [...new Set(invaders.filter(i => i.alive).map(i => i.col))]
        if (cols.length && bombs.length < 2 + wave) {
          const col = cols[Math.floor(Math.random() * cols.length)]
          const lowest = invaders.filter(i => i.alive && i.col === col).sort((a, b) => b.row - a.row)[0]
          const b = invaderBox(lowest)
          bombs.push({ x: b.x + b.w / 2, y: b.y + b.h })
        }
      }

      motherIn -= dt
      if (motherIn <= 0 && !mother) {
        const fromLeft = Math.random() < 0.5
        mother = {
          x: fromLeft ? -16 : ARCADE_W + 16,
          vx: fromLeft ? 42 : -42,
          points: [50, 100, 150, 300][Math.floor(Math.random() * 4)],
        }
        motherIn = 16 + Math.random() * 10
      }
    }

    if (mother) {
      mother.x += mother.vx * dt
      if (mother.x < -20 || mother.x > ARCADE_W + 20) mother = null
    }

    if (shot) {
      shot.y -= SHOT_SPEED * dt
      let spent = shot.y < 16
      if (!spent && chipShield(shot.x, shot.y)) spent = true
      if (!spent && mother) {
        const s = size('mother')
        if (Math.abs(shot.x - mother.x) < s.w / 2 + 1 && shot.y > 18 && shot.y < 18 + s.h + 2) {
          burst('mother', mother.x - s.w / 2, 18, mother.vx)
          popups.push({ x: mother.x, y: 16, text: String(mother.points), life: 1.4 })
          addScore(mother.points)
          mother = null
          spent = true
        }
      }
      if (!spent) {
        for (const inv of invaders) {
          if (!inv.alive) continue
          const b = invaderBox(inv)
          if (shot.x >= b.x - 1 && shot.x <= b.x + b.w + 1 && shot.y >= b.y && shot.y <= b.y + b.h + 3) {
            inv.alive = false
            burst(inv.kind, b.x, b.y)
            addScore(POINTS[inv.kind] ?? 10)
            spent = true
            break
          }
        }
      }
      // A shot can meet a bomb head on and both go.
      if (!spent) {
        const i = bombs.findIndex(b => Math.abs(b.x - shot!.x) < 2 && Math.abs(b.y - shot!.y) < 5)
        if (i >= 0) {
          bombs.splice(i, 1)
          spent = true
        }
      }
      if (spent) shot = null
    }

    const pw = size('player').w
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i]
      b.y += BOMB_SPEED * dt
      if (b.y > GROUND_Y || chipShield(b.x, b.y + 3)) {
        bombs.splice(i, 1)
        continue
      }
      if (state === 'playing' && Math.abs(b.x - playerX) < pw / 2 && b.y + 4 > PLAYER_Y && b.y < PLAYER_Y + 6) {
        bombs.splice(i, 1)
        killPlayer()
      }
    }

    if (state === 'playing') {
      for (const inv of invaders) {
        if (!inv.alive) continue
        const b = invaderBox(inv)
        // Invaders plough straight through shields they reach.
        for (let x = b.x; x < b.x + b.w; x += BLOCK) chipShield(x, b.y + b.h - 1)
        if (b.y + b.h >= PLAYER_Y) {
          lives = 1
          killPlayer()
          break
        }
      }

      if (invaders.every(i => !i.alive)) {
        wave++
        formation()
        bombs = []
        shot = null
        bannerTime = 1.2
      }
    }

    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i]
      d.life -= dt * 1.2
      if (d.life <= 0) {
        debris.splice(i, 1)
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
  }

  const sprite = (ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, alt = false) => {
    const rows = SPRITES[kind]
    const blink = !calm && Math.floor(time * 4) % 2 === 0
    for (let r = 0; r < rows.length; r++) {
      // The second march frame tucks the bottom row in by a pixel, so ships look like they paddle.
      const shift = alt && r === rows.length - 1 ? 1 : 0
      for (let c = 0; c < rows[r].length; c++) {
        const cell = rows[r][c]
        if (cell === '.') continue
        ctx.fillStyle = cell === 'o' ? (blink ? BONE : VOLT) : VOLT
        const cx = c < rows[r].length / 2 ? c + shift : c - shift
        ctx.fillRect(Math.round(x) + cx, Math.round(y) + r, 1, 1)
      }
    }
  }

  const text = (ctx: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, align: CanvasTextAlign) => {
    ctx.font = `700 ${px}px ${fontFamily}`
    ctx.textAlign = align
    ctx.fillText(s, x, y)
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#0b0b0d'
    ctx.fillRect(0, 0, ARCADE_W, ARCADE_H)
    ctx.textBaseline = 'middle'

    ctx.save()
    ctx.shadowColor = VOLT
    ctx.shadowBlur = 4

    for (const inv of invaders) {
      if (!inv.alive) continue
      const b = invaderBox(inv)
      sprite(ctx, inv.kind, b.x, b.y, frame === 1)
    }
    if (mother) sprite(ctx, 'mother', mother.x - size('mother').w / 2, 18)
    if (state !== 'dying' && state !== 'over') sprite(ctx, 'player', playerX - size('player').w / 2, PLAYER_Y)

    ctx.fillStyle = VOLT
    for (const s of shields) {
      ctx.globalAlpha = 0.75
      for (let r = 0; r < s.cells.length; r++) {
        for (let c = 0; c < s.cells[r].length; c++) {
          if (s.cells[r][c]) ctx.fillRect(s.x + c * BLOCK, s.y + r * BLOCK, BLOCK, BLOCK)
        }
      }
    }
    ctx.globalAlpha = 1

    ctx.fillStyle = BONE
    if (shot) ctx.fillRect(shot.x - 0.5, shot.y, 1, 4)
    for (const b of bombs) {
      // Zigzag bombs, so they read as enemy fire rather than the player's straight shot.
      const z = Math.floor((b.y + time * 40) / 2) % 2 ? 1 : 0
      ctx.fillRect(b.x - 1 + z, b.y, 1, 1)
      ctx.fillRect(b.x - z, b.y + 1, 1, 1)
      ctx.fillRect(b.x - 1 + z, b.y + 2, 1, 1)
      ctx.fillRect(b.x - z, b.y + 3, 1, 1)
    }
    ctx.restore()

    for (const d of debris) {
      ctx.globalAlpha = Math.max(d.life, 0)
      ctx.fillStyle = d.color
      ctx.fillRect(d.x, d.y, 1, 1)
    }
    ctx.globalAlpha = 1

    // Ground line and HUD.
    ctx.fillStyle = VOLT
    ctx.globalAlpha = 0.6
    ctx.fillRect(0, GROUND_Y, ARCADE_W, 0.5)
    ctx.globalAlpha = 1

    const pad = (n: number) => String(n).padStart(6, '0')
    ctx.fillStyle = 'rgba(242, 241, 236, 0.6)'
    text(ctx, 'SCORE', 6, 7, 5, 'left')
    text(ctx, 'HI', ARCADE_W - 6, 7, 5, 'right')
    ctx.fillStyle = VOLT
    text(ctx, pad(score), 30, 7, 5, 'left')
    ctx.fillStyle = BONE
    text(ctx, pad(hi), ARCADE_W - 16, 7, 5, 'right')

    for (let i = 0; i < Math.max(0, lives - (state === 'playing' || state === 'dying' ? 1 : 0)); i++) {
      ctx.save()
      ctx.globalAlpha = 0.7
      sprite(ctx, 'player', 6 + i * 14, GROUND_Y + 4)
      ctx.restore()
    }
    ctx.fillStyle = 'rgba(242, 241, 236, 0.6)'
    text(ctx, `WAVE ${wave}`, ARCADE_W - 6, GROUND_Y + 7, 5, 'right')

    ctx.fillStyle = VOLT
    for (const p of popups) {
      ctx.globalAlpha = Math.min(1, p.life)
      text(ctx, p.text, p.x, p.y, 5, 'center')
    }
    ctx.globalAlpha = 1

    const blinkOn = calm || Math.floor(time * 2) % 2 === 0
    if (state === 'ready') {
      ctx.fillStyle = 'rgba(11, 11, 13, 0.7)'
      ctx.fillRect(0, ARCADE_H / 2 + 2, ARCADE_W, 34)
      ctx.fillStyle = VOLT
      text(ctx, 'DEFEND THE GRID', ARCADE_W / 2, ARCADE_H / 2 + 12, 9, 'center')
      ctx.fillStyle = BONE
      if (blinkOn) text(ctx, startPrompt, ARCADE_W / 2, ARCADE_H / 2 + 27, 6, 'center')
    } else if (state === 'over') {
      ctx.fillStyle = 'rgba(11, 11, 13, 0.7)'
      ctx.fillRect(0, ARCADE_H / 2 + 2, ARCADE_W, 34)
      ctx.fillStyle = VOLT
      text(ctx, 'GAME OVER', ARCADE_W / 2, ARCADE_H / 2 + 12, 11, 'center')
      ctx.fillStyle = BONE
      if (stateTime > 1 && blinkOn) text(ctx, startPrompt, ARCADE_W / 2, ARCADE_H / 2 + 27, 6, 'center')
    } else if (bannerTime > 0) {
      ctx.fillStyle = VOLT
      text(ctx, `WAVE ${wave}`, ARCADE_W / 2, ARCADE_H / 2 + 20, 10, 'center')
    }
  }

  return {
    update,
    draw,
    press,
    get state() {
      return state
    },
  }
}
