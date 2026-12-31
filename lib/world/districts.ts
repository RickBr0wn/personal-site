// The map: four districts, one per corner of the stage, each reached by a main
// road from the centre. Everything that needs to know where things are (projects,
// roads, gates, bots, scenery) reads it from here, so the map can't drift apart.

/** Half the width of the fenced stage. */
export const FENCE_HALF = 32

export type DistrictId = 'games' | 'web' | 'apple' | 'lab'

export type District = {
  id: DistrictId
  name: string
  /** Which corner: x is left (-1) or right (1), z is far (-1) or near the camera (1). */
  corner: [-1 | 1, -1 | 1]
}

// The camera always looks towards -z, so the two far corners are the ones in view on arrival.
export const DISTRICTS: District[] = [
  { id: 'games', name: 'Games', corner: [-1, -1] },
  { id: 'web', name: 'Web', corner: [1, -1] },
  { id: 'apple', name: 'Apple', corner: [-1, 1] },
  { id: 'lab', name: 'Lab', corner: [1, 1] },
]

/** A spot in a district: `along` its main road from the centre, and `side` of it. */
type RoadSpot = { along: number; side: number }

/**
 * Where projects stand, in the order they fill up. The order staggers left and
 * right, so a half-full district still looks spread out. At least 9 apart.
 */
const PLOTS: RoadSpot[] = [
  { along: 15, side: 6 },
  { along: 24, side: -9 },
  { along: 15, side: -6 },
  { along: 24, side: 9 },
  { along: 33, side: 5 },
  { along: 33, side: -5 },
]
export const PLOTS_PER_DISTRICT = PLOTS.length

/** Distances along each main road. */
export const ROAD_START = 4.5
export const GATE_ALONG = 9.5
const PATROL_ALONG = 20
const LANDMARK_ALONG = 40.5

/** Half the gap between a gate's two pylons. */
export const GATE_HALF_WIDTH = 2.6

export function getDistrict(id: DistrictId): District {
  return DISTRICTS.find(d => d.id === id)!
}

/** Turn a spot in a district into world x and z. Main roads run diagonally into the corners. */
export function toWorld({ corner: [cx, cz] }: District, along: number, side = 0): [number, number] {
  return [(cx * (along - side)) / Math.SQRT2, (cz * (along + side)) / Math.SQRT2]
}

export function plotSpot(index: number): RoadSpot {
  const spot = PLOTS[index]
  if (!spot) throw new Error(`A district only has ${PLOTS_PER_DISTRICT} plots. Add more to PLOTS, or use another district.`)
  return spot
}

export function plotPosition(id: DistrictId, index: number): [number, number, number] {
  const { along, side } = plotSpot(index)
  const [x, z] = toWorld(getDistrict(id), along, side)
  return [x, 0, z]
}

export const gatePosition = (d: District) => toWorld(d, GATE_ALONG)
/** One patrol bot guards each main road, between the plots and clear of all of them. */
export const patrolHome = (d: District) => toWorld(d, PATROL_ALONG)
export const landmarkPosition = (d: District) => toWorld(d, LANDMARK_ALONG)

/** Shortest distance from a point to any of the four main roads. */
export function distanceToRoad(x: number, z: number) {
  // The four roads are the two diagonals of the stage.
  return Math.min(Math.abs(x - z), Math.abs(x + z)) / Math.SQRT2
}
