import { useSyncExternalStore } from 'react'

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
}

export const MAX_LIVES = 3

const EXPLORED_KEY = 'world-explored'

const initial: GameState = { level: null, collected: [], lives: MAX_LIVES, explored: [] }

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
    if (!state.collected.includes(id)) set({ collected: [...state.collected, id] })
  },
  explore(id: string) {
    if (state.explored.includes(id)) return
    set({ explored: [...state.explored, id] })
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
    set({ lives: left > 0 ? left : MAX_LIVES })
    return left <= 0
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
