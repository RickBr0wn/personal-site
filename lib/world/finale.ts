import * as THREE from 'three'

// Per-frame state for the end-of-run finale, shared between scene pieces without React
// state (same reasoning as feel.ts: it changes every frame).

/** World point a beacon's converging line starts from, by project id. Written by each Beacon. */
export const beaconAnchors = new Map<string, THREE.Vector3>()

export const finaleFx = {
  /** 0..1. How hard the monument is spinning up. */
  spin: 0,
}
