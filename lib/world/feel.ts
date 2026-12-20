// Shared per-frame "game feel" state. The character writes, the camera and the
// dust system read. Plain mutable module state on purpose: it changes every
// frame, and routing it through React state would re-render the scene 60 times
// a second.

export const feel = {
  /** 0..1. Camera shake strength; squared when applied so small hits stay subtle. */
  trauma: 0,
  /** Current ground speed of the character, units per second. */
  speed: 0,
  /** 0..1. Extra FOV punch while dashing, decays back to 0. */
  dashKick: 0,
  /** Character velocity, read by the camera to look ahead. */
  vx: 0,
  vz: 0,
  /**
   * World point the camera should ease toward, e.g. an open level. Optional y lifts the
   * gaze toward that height; wide pulls the camera back to frame something big.
   */
  focus: null as { x: number; z: number; y?: number; wide?: boolean } | null,
  /** Seconds left in which bots can't catch the player again. Counted down by the character. */
  invulnerable: 0,
}

/**
 * One-off orders for the character, consumed on its next frame. Bots write
 * these rather than moving the player themselves, so the character's own
 * velocity and walk target stay in step with where it ends up.
 */
export const playerCommands = {
  /** Shove the player along this velocity, like a dash it didn't choose. */
  knock: null as { x: number; z: number } | null,
  /** Teleport the player to the centre and stop it dead. */
  warp: false,
}

export function addTrauma(amount: number) {
  feel.trauma = Math.min(1, feel.trauma + amount)
}

export type DustBurst = { x: number; z: number; count: number; power: number }

/** Bursts queued by the character this frame, drained by <Dust />. */
export const dustQueue: DustBurst[] = []

export function emitDust(x: number, z: number, count: number, power: number) {
  dustQueue.push({ x, z, count, power })
}

/** Frame-rate independent smoothing: fraction to move toward a target this frame. */
export function damp(rate: number, dt: number) {
  return 1 - Math.exp(-rate * dt)
}
