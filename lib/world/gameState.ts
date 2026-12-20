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
}

export const MAX_LIVES = 3

const initial: GameState = { level: null, collected: [], lives: MAX_LIVES }
let state: GameState = initial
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
    state = initial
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
