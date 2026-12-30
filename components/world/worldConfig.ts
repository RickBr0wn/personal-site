import type { Obstacle } from '@/lib/world/collision'
import { ELEVATED_PLATFORM, stepsFootprint } from '@/lib/world/dioramaGeometry'

export const PROXIMITY_RADIUS = 2.5

export type ProjectNodeData = {
  id: string
  label: string
  oneliner: string
  live: string
  github: string
  position: [number, number, number]
  color: string
  liveLabel?: string
  githubLabel?: string
  /** Shown on the level card, e.g. "Game" or "iOS". */
  kind: string
  stack: string[]
  /** False for private repos: their links would 404 for visitors, so the card hides them. */
  publicSource: boolean
  /** Raised on a platform with front steps (see DioramaBase). The steps are solid too. */
  elevated?: boolean
  /** Longer write-up for the projects page. Nodes without one are world-only (hubs). */
  description?: string
  year?: string
}

// Order sets level numbers: games first, matching the projects page's sections.
export const WORLD_NODES: ProjectNodeData[] = [
  {
    id: 'horse-racing',
    description: 'Multiplayer horse racing party game. Players bet fake money on simulated races controlled by a host.',
    year: '2026',
    kind: 'Game',
    stack: ['Next.js', 'TypeScript', 'Prisma', 'Neon', 'Pusher'],
    publicSource: true,
    label: 'horse-racing',
    oneliner: 'Multiplayer horse racing party game. Bet fake money, pick your horse.',
    live: 'https://horse-racing-five.vercel.app',
    github: 'https://github.com/RickBr0wn/horse-racing',
    position: [9.5, 0, 6.5],
    color: '#c9853a',
  },
  {
    id: 'nurchi',
    description: 'Raise a virtual pet. Keep it fed, keep it happy, try not to let it die. Built with Swift and SwiftUI.',
    year: '2026',
    kind: 'Game',
    stack: ['Swift', 'SwiftUI'],
    publicSource: false,
    label: 'nurchi',
    oneliner: 'Raise a virtual pet. Keep it fed, keep it happy, try not to let it die.',
    live: 'https://github.com/RickBr0wn/nurchi',
    github: 'https://github.com/RickBr0wn/nurchi',
    position: [10.5, 0, -14],
    color: '#b06080',
  },
  {
    id: 'hackshell',
    elevated: true,
    description: 'Managed Kali Linux boxes for HTB and CTF players. Browser terminal plus SSH via Tailscale, no local setup required.',
    year: '2026',
    kind: 'Web',
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Stripe', 'Docker'],
    publicSource: false,
    label: 'hackshell',
    oneliner: 'Browser terminal for HTB and CTF players. SSH via Tailscale, no local setup.',
    live: 'https://hackshell-psi.vercel.app/',
    github: 'https://github.com/RickBr0wn/hackshell.io',
    position: [17, 0, -5],
    color: '#4f7ba3',
  },
  {
    id: 'leafy-living',
    description: 'Website for Leafy Living, a small UK brand about plants, handmade pots, and simple ways to make your home greener.',
    year: '2026',
    kind: 'Web',
    stack: ['Next.js', 'Tailwind', 'Resend'],
    publicSource: false,
    label: 'leafy living',
    oneliner: 'A UK brand about plants, handmade pots, and making your home greener.',
    live: 'http://leafy-living.com',
    github: 'https://github.com/RickBr0wn/leafy-living',
    position: [-12.5, 0, -12],
    color: '#5a8a4a',
  },
  {
    id: 'claynote',
    elevated: true,
    description: 'iOS app for tracking pottery pieces through the making process, from first throw to final glaze.',
    year: '2026',
    kind: 'iOS',
    stack: ['Swift', 'SwiftUI'],
    publicSource: false,
    label: 'Thrown',
    oneliner: 'Tracking pottery pieces from first touch to final glaze.',
    live: 'https://github.com/RickBr0wn/claynote',
    github: 'https://github.com/RickBr0wn/claynote',
    position: [-9.5, 0, 15],
    color: '#b05a3a',
  },
  {
    id: 'perkolate',
    description: 'Menu bar app that keeps your display awake. Toggle on or off, set a countdown timer, and control it with Siri and Shortcuts.',
    year: '2026',
    kind: 'macOS',
    stack: ['Swift', 'AppKit', 'App Intents'],
    publicSource: false,
    label: 'Perkolate',
    oneliner: 'Keeps your Mac display awake. Menu bar toggle, timer, Siri support.',
    live: 'https://github.com/RickBr0wn/perkolate',
    github: 'https://github.com/RickBr0wn/perkolate',
    position: [-11, 0, 3],
    color: '#5a7a9a',
  },
  {
    id: 'github',
    kind: 'Hub',
    stack: [],
    publicSource: true,
    label: 'GitHub',
    oneliner: 'The rest of the work lives here.',
    live: 'https://github.com/RickBr0wn',
    github: 'https://github.com/RickBr0wn',
    position: [1, 0, -11.5],
    color: '#8a8070',
  },
  {
    id: 'open-source',
    kind: 'Open source',
    stack: ['JavaScript', 'Lua'],
    publicSource: true,
    label: 'open source',
    oneliner: 'Merged PRs to p5.js Web Editor. Nmap fix pending review.',
    live: 'https://github.com/processing/p5.js-web-editor/pulls?q=author%3ARickBr0wn',
    github: 'https://github.com/nmap/nmap/issues/3324',
    position: [2, 0, 10.8],
    color: '#7a5a9a',
    liveLabel: 'p5.js',
    githubLabel: 'Nmap',
  },
]

export type CollectibleData = {
  id: string
  position: [number, number, number]
}

/** Where the stage's centrepiece stands. */
export const MONUMENT_POSITION: [number, number, number] = [-3.5, 0, -7]

/** The player's body radius, for keeping it out of solid things. */
const PLAYER_RADIUS = 0.35

/**
 * Round footprints the player can't walk into: every project and the monument.
 * 1.5 covers the widest diorama platform (3 x 3), and stays inside the level
 * trigger, so walking up to a project still opens its card.
 */
export const OBSTACLES: Obstacle[] = [
  ...WORLD_NODES.map(n => ({ kind: 'circle' as const, x: n.position[0], z: n.position[2], r: 1.5 + PLAYER_RADIUS })),
  // A raised diorama's front steps stick out past its circle, so they get a box of their own.
  ...WORLD_NODES.filter(n => n.elevated).map(n => {
    const steps = stepsFootprint(ELEVATED_PLATFORM, ELEVATED_PLATFORM)
    const [x, , z] = n.position
    return {
      kind: 'box' as const,
      minX: x - steps.halfX,
      maxX: x + steps.halfX,
      minZ: z + steps.zMin,
      maxZ: z + steps.zMax,
      pad: PLAYER_RADIUS,
    }
  }),
  { kind: 'circle', x: MONUMENT_POSITION[0], z: MONUMENT_POSITION[2], r: 1.5 + PLAYER_RADIUS },
]

/**
 * How close the player must be to a project's centre to open its card. Raised
 * dioramas need more, because their solid steps stop the player further out.
 */
export function triggerRadius(node: ProjectNodeData) {
  if (!node.elevated) return PROXIMITY_RADIUS
  const steps = stepsFootprint(ELEVATED_PLATFORM, ELEVATED_PLATFORM)
  return steps.zMax + PLAYER_RADIUS + 0.15
}

/** One chip per project, so the count matches the speech lines. */
export const CHIP_COUNT = WORLD_NODES.length

// Scatter rules. Chips keep well clear of the level triggers: a chip's speech
// bubble and a level card opening at the same moment fight for attention.
const STAGE_HALF = 17.5 // inside the fence, with room to turn
const SPAWN_CLEARANCE = 4
const LEVEL_CLEARANCE = 2 // beyond each project's trigger: pickup reach plus a margin
const MONUMENT_CLEARANCE = 2.5
const CHIP_SPACING = 5

/**
 * Place the chips at random across the stage, so each visit is a fresh hunt.
 * Rejection sampling: try random points and keep the ones that break no rule.
 * If the rules can't all be met, the spacing between chips relaxes first.
 */
export function scatterChips(random: () => number = Math.random): CollectibleData[] {
  const placed: [number, number][] = []
  for (let spacing = CHIP_SPACING; placed.length < CHIP_COUNT; spacing *= 0.8) {
    for (let attempt = 0; attempt < 2000 && placed.length < CHIP_COUNT; attempt++) {
      const x = (random() * 2 - 1) * STAGE_HALF
      const z = (random() * 2 - 1) * STAGE_HALF
      const clear =
        Math.hypot(x, z) >= SPAWN_CLEARANCE &&
        Math.hypot(x - MONUMENT_POSITION[0], z - MONUMENT_POSITION[2]) >= MONUMENT_CLEARANCE &&
        WORLD_NODES.every(n => Math.hypot(x - n.position[0], z - n.position[2]) >= triggerRadius(n) + LEVEL_CLEARANCE) &&
        placed.every(([px, pz]) => Math.hypot(x - px, z - pz) >= spacing)
      if (clear) placed.push([x, z])
    }
  }
  return placed.map(([x, z], i) => ({ id: `chip-${i}`, position: [x, 0, z] }))
}

/**
 * Said in pickup order, whichever chip it is, so they read as a story from the
 * first chip onwards. The last chip shows the completion banner instead, so
 * there is one line fewer than there are chips. Keep them factual and short:
 * the bubble is about 220px wide.
 */
export const SPEECH_LINES = [
  "That's one. In a hurry? Space dashes, or double-click (double-tap) where you're heading.",
  "I'm a self-taught developer, based in the South East of England.",
  'Gamer all my life. Now I make them: Unity and C#, three.js for the browser.',
  "This whole world is React and three.js. You're walking around my portfolio.",
  'Swift when it lives on Apple kit: a Mac menu bar app and a virtual pet so far.',
  'Away from the keyboard I throw pots. That is where Thrown came from.',
  'I have fixes merged into the p5.js Web Editor. One for Nmap is in review.',
]

/** Said shortly after the player arrives, so they know to go chip hunting. */
export const INTRO_LINE = `Hi, I'm Richard. Grab the ${CHIP_COUNT} glowing data chips: each one tells you something about me.`

/** Said the first time a patrol bot catches the player. */
export const FIRST_CATCH_LINE = 'Ow! Patrol bots. They are slower than me: walk away, or Space to dash clear.'

/** Shouted, one at random, when a patrol bot starts chasing. Keep them tiny. */
export const HELP_LINES = ['Help!', 'Help! Bot!', 'Somebody help!', 'Eek! Help!', 'Not again! Help!', 'Leave me alone!']

/** A patrol bot's answer to a cry for help, one at random. Friendly menace, never nasty. */
export const BOT_REPLIES = [
  'Halt! Data inspection.',
  'No help here. Only hugs.',
  'Beep. I just want to say hi!',
  'Help is not in my programming.',
  'Come back! I am friendly. Mostly.',
  'Those chips look heavy. Let me hold them.',
]

/** Said when the last life goes and the player is sent back to the centre. */
export const RESPAWN_LINE = 'Rebooted at the centre. Lives topped up, and I kept my chips.'

/** Two-digit level number, shared by the world's level cards and the projects page. */
export function levelNumber(id: string) {
  return String(WORLD_NODES.findIndex(n => n.id === id) + 1).padStart(2, '0')
}

export type ProjectLinks = {
  primaryUrl: string | null
  primaryLabel: string
  sourceUrl: string | null
  sourceLabel: string
}

/**
 * Which links a project shows. A live site gets Play (games) or Visit; a public
 * repo with no live site gets Visit to the repo; private repos never link to
 * their source, because visitors would hit a 404.
 */
export function projectLinks(node: ProjectNodeData): ProjectLinks {
  const hasLiveSite = node.live !== node.github
  return {
    primaryUrl: hasLiveSite || node.publicSource ? node.live : null,
    primaryLabel: node.liveLabel ?? (hasLiveSite && node.kind === 'Game' ? 'Play' : 'Visit'),
    sourceUrl: hasLiveSite && node.publicSource ? node.github : null,
    sourceLabel: node.githubLabel ?? 'Source',
  }
}
