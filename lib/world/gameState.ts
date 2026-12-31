import { useSyncExternalStore } from 'react'
import { CHIP_COUNT, WORLD_NODES, districtNodes } from '@/components/world/worldConfig'
import { DISTRICTS, type DistrictId } from './districts'

// Game state shared between the 3D scene (which detects events) and the DOM
// overlays (level card, HUD), which live outside the <Canvas>. A tiny store with
// useSyncExternalStore keeps it dependency-free and only re-renders subscribers
// whose selected value changed.

export type GameState = {
  /** Id of the project level the player is standing in, or null. */
  level: string | null
  /** Ids of collected data chips, in pickup order. */
  collected: readonly string[]
  /** Lives left before a patrol bot sends the player back to the centre. */
  lives: number
  /** Ids of projects the player has reached, whose beams are lit. Persisted across visits. */
  explored: readonly string[]
  /** Times a patrol bot caught the player this run. */
  caught: number
  /** performance.now() when the run started and when it was completed, for the end card. */
  startedAt: number
  finishedAt: number | null
  /**
   * playing: normal play. finale: both goals done, the monument sequence is running.
   * ended: the end card is showing. free: card dismissed, wandering a finished world.
   */
  phase: 'playing' | 'finale' | 'ended' | 'free'
  /** A short banner for finishing a goal or a district, cleared by the HUD. */
  cheer: { title: string; line: string } | null
}

export type Phase = GameState['phase']

export const MAX_LIVES = 3

const EXPLORED_KEY = 'world-explored'

const initial: GameState = {
  level: null,
  collected: [],
  lives: MAX_LIVES,
  explored: [],
  caught: 0,
  startedAt: 0,
  finishedAt: null,
  phase: 'playing',
  cheer: null,
}

const chipsDone = (s: GameState) => s.collected.length >= CHIP_COUNT
const beamsDone = (s: GameState) => WORLD_NODES.every(n => s.explored.includes(n.id))
/** Both goals of the run: every data chip found and every project beam lit. */
export const runComplete = (s: GameState) => chipsDone(s) && beamsDone(s)
export const exploredCount = (s: GameState) => WORLD_NODES.filter(n => s.explored.includes(n.id)).length

/** Every project in the district has its beam lit, so its gate and landmark light up too. */
export const districtLit = (s: GameState, id: DistrictId) => {
  const nodes = districtNodes(id)
  return nodes.length > 0 && nodes.every(n => s.explored.includes(n.id))
}

/** After a goal moves on, start the finale if the run is now complete, or cheer the goal just finished. */
function afterProgress(before: GameState) {
  if (state.phase !== 'playing') return
  if (runComplete(state)) {
    set({ phase: 'finale', finishedAt: performance.now(), cheer: null })
  } else if (chipsDone(state) && !chipsDone(before)) {
    set({ cheer: { title: 'All data found', line: 'Now light every project' } })
  } else if (beamsDone(state) && !beamsDone(before)) {
    set({ cheer: { title: 'Every project lit', line: 'Now find the data' } })
  } else {
    const lit = DISTRICTS.find(d => districtLit(state, d.id) && !districtLit(before, d.id))
    if (lit) set({ cheer: { title: 'District complete', line: `${lit.name} lit up` } })
  }
}

// Explored projects outlive the run, so read them once on the client. On the server this
// stays empty, which is also the hydration snapshot below.
function loadExplored(): readonly string[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(EXPLORED_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

let state: GameState = { ...initial, explored: loadExplored() }
const listeners = new Set<() => void>()

function set(next: Partial<GameState>) {
  state = { ...state, ...next }
  listeners.forEach(listener => listener())
}

export const game = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  enterLevel(id: string) {
    if (state.level !== id) set({ level: id })
  },
  leaveLevel(id: string) {
    // Only clear if we're leaving the level that's open, so overlapping ranges can't clobber each other.
    if (state.level === id) set({ level: null })
  },
  collect(id: string) {
    if (state.collected.includes(id)) return
    const before = state
    set({ collected: [...state.collected, id] })
    afterProgress(before)
  },
  explore(id: string) {
    if (state.explored.includes(id)) return
    const before = state
    set({ explored: [...state.explored, id] })
    afterProgress(before)
    try {
      localStorage.setItem(EXPLORED_KEY, JSON.stringify(state.explored))
    } catch {
      // Private mode or full storage: progress just won't survive a reload.
    }
  },
  /**
   * A bot caught the player. Returns true when that was the last life: the lives
   * refill and the caller sends the player back to the centre. Chips are kept.
   */
  loseLife(): boolean {
    const left = state.lives - 1
    set({ lives: left > 0 ? left : MAX_LIVES, caught: state.caught + 1 })
    return left <= 0
  },
  /** The world opened: start the clock. */
  start() {
    set({ startedAt: performance.now() })
  },
  clearCheer() {
    if (state.cheer) set({ cheer: null })
  },
  /** The finale finished playing: show the end card. */
  endFinale() {
    if (state.phase === 'finale') set({ phase: 'ended' })
  },
  /** Close the end card and keep wandering. */
  dismissEnd() {
    if (state.phase === 'ended') set({ phase: 'free' })
  },
  reset() {
    // Explored projects are progress across visits, not part of a run.
    state = { ...initial, explored: state.explored }
    listeners.forEach(listener => listener())
  },
}

/** Subscribe to part of the game state. Selectors must return primitives or existing references. */
export function useGame<T>(selector: (s: GameState) => T): T {
  return useSyncExternalStore(
    game.subscribe,
    () => selector(state),
    () => selector(initial),
  )
}
