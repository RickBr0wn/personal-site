// Flat 2D collision on the floor plane (x, z): enough for a character walking
// round static props. Sizes already include the player's body radius, so the
// player itself can be treated as a point.

export type Obstacle =
  | { kind: 'circle'; x: number; z: number; r: number }
  /** An axis-aligned box with rounded corners `pad` wide. */
  | { kind: 'box'; minX: number; maxX: number; minZ: number; maxZ: number; pad: number }

type Point = { x: number; z: number }

/**
 * If `p` is inside `o`, move it to the nearest point on the edge and return the
 * outward direction there; otherwise leave it and return null.
 */
export function pushOut(p: Point, o: Obstacle): { nx: number; nz: number } | null {
  if (o.kind === 'circle') {
    const dx = p.x - o.x
    const dz = p.z - o.z
    const dist = Math.hypot(dx, dz)
    if (dist >= o.r) return null
    const nx = dist > 1e-4 ? dx / dist : 0
    const nz = dist > 1e-4 ? dz / dist : 1
    p.x = o.x + nx * o.r
    p.z = o.z + nz * o.r
    return { nx, nz }
  }

  // Box: measure from the closest point on the box itself.
  const cx = Math.min(Math.max(p.x, o.minX), o.maxX)
  const cz = Math.min(Math.max(p.z, o.minZ), o.maxZ)
  const dx = p.x - cx
  const dz = p.z - cz
  const dist = Math.hypot(dx, dz)
  if (dist >= o.pad) return null
  if (dist > 1e-4) {
    const nx = dx / dist
    const nz = dz / dist
    p.x = cx + nx * o.pad
    p.z = cz + nz * o.pad
    return { nx, nz }
  }
  // Right inside the box: leave by the nearest side.
  const exits = [
    { d: p.x - o.minX, nx: -1, nz: 0 },
    { d: o.maxX - p.x, nx: 1, nz: 0 },
    { d: p.z - o.minZ, nx: 0, nz: -1 },
    { d: o.maxZ - p.z, nx: 0, nz: 1 },
  ]
  const exit = exits.reduce((a, b) => (b.d < a.d ? b : a))
  if (exit.nx) p.x = exit.nx < 0 ? o.minX - o.pad : o.maxX + o.pad
  else p.z = exit.nz < 0 ? o.minZ - o.pad : o.maxZ + o.pad
  return { nx: exit.nx, nz: exit.nz }
}
