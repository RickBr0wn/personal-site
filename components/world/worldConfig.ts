import { pushOut, type Obstacle } from '@/lib/world/collision'
import { ELEVATED_PLATFORM, stepsFootprint } from '@/lib/world/dioramaGeometry'
import {
  DISTRICTS,
  FENCE_HALF,
  GATE_HALF_WIDTH,
  gatePosition,
  landmarkPosition,
  plotPosition,
  type DistrictId,
} from '@/lib/world/districts'

export const PROXIMITY_RADIUS = 2.5

export type ProjectNodeData = {
  id: string
  label: string
  oneliner: string
  live: string
  github: string
  district: DistrictId
  /** Its place among the district's plots, counting from 0. */
  plot: number
  /** Worked out from the district and plot, never set by hand. */
  position: [number, number, number]
  color: string
  liveLabel?: string
  githubLabel?: string
  /** Shown on the level card, e.g. "Game" or "iOS". The projects page groups by it. */
  kind: string
  stack: string[]
  /** False for private repos: their links would 404 for visitors, so the card hides them. */
  publicSource: boolean
  /** Raised on a platform with front steps (see DioramaBase). The steps are solid too. */
  elevated?: boolean
  /** Longer write-up for the projects page. Nodes without one are world-only (hubs). */
  description?: string
  year?: string
  /** Shown where the link would go, for a project nobody can visit yet, e.g. "In development". */
  status?: string
  /** A real screenshot, 16:10. */
  image?: { src: string; alt: string }
}

// Order sets level numbers: games first, matching the projects page's sections. It also
// sets plots: each project takes the next free one in its district.
const PROJECTS: Omit<ProjectNodeData, 'plot' | 'position'>[] = [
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
    district: 'games',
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
    district: 'games',
    color: '#b06080',
  },
  {
    id: 'tidy-up',
    description: 'A cosy, ad-free object sorting puzzle for Android. Each basket names something, and you hunt through a cluttered room to find six of it. Five rooms so far, with 216 objects in each.',
    year: '2026',
    kind: 'Game',
    stack: ['Unity', 'C#', 'Android'],
    publicSource: false,
    status: 'In development',
    image: { src: '/projects/tidy-up.webp', alt: 'A kitchen floor in Tidy Up, covered in fruit, bread, pans and a toaster' },
    label: 'Tidy Up',
    oneliner: 'A cosy sorting puzzle. Hunt through a cluttered room and put everything in its place.',
    live: 'https://github.com/RickBr0wn/tidy-up',
    github: 'https://github.com/RickBr0wn/tidy-up',
    district: 'games',
    color: '#7a9a6a',
  },
  {
    id: 'cardboard-contraptions',
    description: 'A game for ages 4 to 8 on iPad and iPhone. Build a car from cardboard parts, watch it drive itself down a physics track, then unfold it into a robot made from the same parts.',
    year: '2026',
    kind: 'Game',
    stack: ['Swift', 'SwiftUI', 'SpriteKit'],
    publicSource: false,
    status: 'In development',
    image: { src: '/projects/cardboard-contraptions.webp', alt: 'A red cardboard car with a crane, a rocket and monster wheels driving over felt hills' },
    label: 'Cardboard Contraptions',
    oneliner: 'Build a cardboard car, watch it drive itself, then unfold it into a robot.',
    live: 'https://github.com/RickBr0wn/cardboard-contraptions',
    github: 'https://github.com/RickBr0wn/cardboard-contraptions',
    district: 'games',
    color: '#c8402e',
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
    district: 'web',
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
    district: 'web',
    color: '#5a8a4a',
  },
  {
    id: 'c64-reference',
    description: 'My notes on programming the Commodore 64 in 6510 assembly, as a searchable one-page site. Instructions with their timings, colours, screen timing and worked examples. It grows as I learn.',
    year: '2026',
    kind: 'Web',
    stack: ['JavaScript', 'HTML', 'CSS', '6510 assembly'],
    publicSource: true,
    image: { src: '/projects/c64-reference.webp', alt: 'The C64 reference site, showing the 16-colour palette' },
    label: 'C64 reference',
    oneliner: 'Searchable Commodore 64 assembly notes, written as I learn to make demo effects.',
    live: 'https://rickbr0wn.github.io/c64-reference/',
    github: 'https://github.com/RickBr0wn/c64-reference',
    district: 'web',
    color: '#6c5eb5',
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
    district: 'apple',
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
    district: 'apple',
    color: '#5a7a9a',
  },
  {
    id: 'forge',
    description: 'A native iPhone workout tracker. It shows what you did last time, what to aim for today and whether you are getting stronger. Logging a set takes seconds, it works offline, and there is no account.',
    year: '2026',
    kind: 'iOS',
    stack: ['Swift', 'SwiftUI', 'SwiftData'],
    publicSource: false,
    status: 'In development',
    image: { src: '/projects/forge.webp', alt: 'Three Forge screens: the workout for today, logging a deadlift, and a strength chart' },
    label: 'Forge',
    oneliner: 'A workout tracker that knows what you lifted last time and what to aim for today.',
    live: 'https://github.com/RickBr0wn/forge',
    github: 'https://github.com/RickBr0wn/forge',
    district: 'apple',
    color: '#ff5a1f',
  },
  {
    id: 'devtop',
    description: 'A terminal dashboard for coding agents working in several projects at once. It shows which are running, which are waiting for me and what each one just did, and jumps straight to the one that needs an answer. I use it every day.',
    year: '2026',
    kind: 'Tool',
    stack: ['Go', 'Bubble Tea', 'tmux'],
    publicSource: false,
    image: { src: '/projects/devtop.webp', alt: 'Devtop in a terminal: an activity graph, four demo projects with their status, and a live event feed' },
    label: 'Devtop',
    oneliner: 'One screen for all my coding agents: who is running, who is stuck and who needs me.',
    live: 'https://github.com/RickBr0wn/devtop',
    github: 'https://github.com/RickBr0wn/devtop',
    district: 'lab',
    color: '#a6e22e',
  },
  {
    id: 'fluente',
    description: 'A Spanish speaking coach for iPhone, for people who know plenty of words but freeze when somebody talks to them. You practise out loud with characters from Spain and Latin America, and get your mistakes corrected as you go. It is an early prototype: I am still choosing the technology behind the voices.',
    year: '2026',
    kind: 'iOS',
    stack: ['Swift', 'SwiftUI', 'TypeScript'],
    publicSource: false,
    status: 'Prototype',
    image: { src: '/projects/fluente.webp', alt: 'Three demo conversations in the Fluente test app, each with one of the learner\'s mistakes corrected' },
    label: 'Fluente',
    oneliner: 'Practise Spanish out loud, before the real conversation happens.',
    live: 'https://github.com/RickBr0wn/fluente',
    github: 'https://github.com/RickBr0wn/fluente',
    district: 'lab',
    color: '#ff6b4a',
  },
  {
    id: 'idiom-studio',
    description: 'A Claude Code plugin that turns a product idea into a proper plan before any code gets written. It interviews me one question at a time, records every decision and writes up the requirements. Nothing moves on until I approve it.',
    year: '2026',
    kind: 'Tool',
    stack: ['TypeScript', 'Node.js', 'Claude Code'],
    publicSource: false,
    status: 'In development',
    image: { src: '/projects/idiom-studio.webp', alt: 'The Idiom Studio dashboard in a terminal, showing a demo project\'s steps, an open decision and recent events' },
    label: 'Idiom Studio',
    oneliner: 'Turns an idea into a plan, one question at a time. Only I can open the gate.',
    live: 'https://github.com/RickBr0wn/idiom-studio',
    github: 'https://github.com/RickBr0wn/idiom-studio',
    district: 'lab',
    color: '#d4ff3a',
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
    district: 'lab',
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
    district: 'lab',
    color: '#7a5a9a',
    liveLabel: 'p5.js',
    githubLabel: 'Nmap',
  },
]

export const WORLD_NODES: ProjectNodeData[] = PROJECTS.map((project, i) => {
  const plot = PROJECTS.slice(0, i).filter(p => p.district === project.district).length
  return { ...project, plot, position: plotPosition(project.district, plot) }
})

export const districtNodes = (id: DistrictId) => WORLD_NODES.filter(n => n.district === id)

export type CollectibleData = {
  id: string
  position: [number, number, number]
}

/** Where the stage's centrepiece stands. */
export const MONUMENT_POSITION: [number, number, number] = [0, 0, -7]

/** The player's body radius, for keeping it out of solid things. */
const PLAYER_RADIUS = 0.35
/** Every district landmark fits on a round base this wide. */
export const LANDMARK_RADIUS = 1.8

/**
 * Footprints the player can't walk into: projects, the monument, gate pylons and landmarks.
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
  ...DISTRICTS.flatMap(d => {
    const [gx, gz] = gatePosition(d)
    const [lx, lz] = landmarkPosition(d)
    return [
      { kind: 'circle' as const, x: gx - GATE_HALF_WIDTH, z: gz, r: 0.25 + PLAYER_RADIUS },
      { kind: 'circle' as const, x: gx + GATE_HALF_WIDTH, z: gz, r: 0.25 + PLAYER_RADIUS },
      { kind: 'circle' as const, x: lx, z: lz, r: LANDMARK_RADIUS + PLAYER_RADIUS },
    ]
  }),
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

// Scatter rules. Chips keep well clear of the level triggers: a chip's speech
// bubble and a level card opening at the same moment fight for attention.
const STAGE_HALF = FENCE_HALF - 2.5 // inside the fence, with room to turn
const SPAWN_CLEARANCE = 4
const LEVEL_CLEARANCE = 2 // beyond each project's trigger: pickup reach plus a margin
const CHIP_SPACING = 12
const MAX_ROUNDS = 40

/**
 * Place the chips at random across the stage, so each visit is a fresh hunt.
 * Rejection sampling: try random points and keep the ones that break no rule.
 * If the rules can't all be met, the spacing between chips and the room around
 * projects relax a little each round. The last round takes any point it's given,
 * so however crowded the stage gets, this always ends with a full set of chips.
 */
export function scatterChips(random: () => number = Math.random): CollectibleData[] {
  const placed: [number, number][] = []
  for (let round = 0, slack = 1; placed.length < CHIP_COUNT; round++, slack *= 0.8) {
    for (let attempt = 0; attempt < 500 && placed.length < CHIP_COUNT; attempt++) {
      const x = (random() * 2 - 1) * STAGE_HALF
      const z = (random() * 2 - 1) * STAGE_HALF
      const clear =
        Math.hypot(x, z) >= SPAWN_CLEARANCE &&
        WORLD_NODES.every(
          n => Math.hypot(x - n.position[0], z - n.position[2]) >= triggerRadius(n) + LEVEL_CLEARANCE * slack,
        ) &&
        // Never inside something solid, where it might be out of reach.
        OBSTACLES.every(o => !pushOut({ x, z }, o)) &&
        placed.every(([px, pz]) => Math.hypot(x - px, z - pz) >= CHIP_SPACING * slack)
      if (clear || round >= MAX_ROUNDS) placed.push([x, z])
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
  'Swift when it lives on Apple kit: a virtual pet, a pottery journal and a Mac menu bar app.',
  'Away from the keyboard I throw pots. That is where Thrown came from.',
  'I have fixes merged into the p5.js Web Editor. One for Nmap is in review.',
]

/**
 * One chip per line, plus the last. Tied to the lines rather than the projects,
 * so adding a project doesn't make the hunt longer.
 */
export const CHIP_COUNT = SPEECH_LINES.length + 1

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
