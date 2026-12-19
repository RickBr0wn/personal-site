// Night-stage palette for the 3D world, matched to the title screen tokens
// in tailwind.config.js (ink, bone, volt).
export const WORLD = {
  sky: '#0b0b0d',
  fog: '#0b0b0d',
  ground: '#121317',
  gridCell: '#1f2128',
  gridSection: '#2f3a12',
  scenery: '#1b1d22',
  sceneryAlt: '#22252b',
  silhouette: '#15161a',
  edge: '#3a3e48',
  volt: '#d4ff3a',
  bone: '#f2f1ec',
  ink: '#0b0b0d',
  platform: '#1e2026',
  platformStep: '#26292f',
} as const

// Colours above 1.0 only exist with toneMapped={false}; they are what bloom picks up.
export const VOLT_GLOW: [number, number, number] = [1.6, 2.2, 0.5]
