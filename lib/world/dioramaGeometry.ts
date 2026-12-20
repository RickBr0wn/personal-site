// Sizes shared by the diorama models and the collision that keeps the player
// out of them, so the two can't drift apart.

/** Platform width and depth of the raised dioramas. */
export const ELEVATED_PLATFORM = 2.8
export const PLATFORM_HEIGHT = 0.4
export const STEP_COUNT = 3
export const STEP_DEPTH = 0.5
/** Steps are this fraction of the platform's width. */
export const STEP_WIDTH_RATIO = 0.6

/**
 * Footprint of a raised diorama's front steps, relative to its centre. The
 * steps run out along +z from the platform's front edge.
 */
export function stepsFootprint(width: number, depth: number) {
  return {
    halfX: (width * STEP_WIDTH_RATIO) / 2,
    zMin: depth / 2,
    zMax: depth / 2 + STEP_DEPTH * STEP_COUNT,
  }
}
