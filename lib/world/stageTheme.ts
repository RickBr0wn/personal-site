import * as THREE from 'three'
import { WORLD, VOLT_GLOW } from './palette'

// The dioramas were modelled for the old daytime world, with browns, greens and
// oranges baked into each file. Rather than re-colour eight files by hand, this
// pass re-skins a finished diorama in one place: solid parts become ink shades
// ranked by how light they were (so shapes still separate), low-poly parts get
// faint lime edge lines, and bright flat accents (screens, code, steam) glow volt.

/** Ink shades, darkest first. A part's original lightness picks its shade. */
const SHADES = ['#1a1c21', '#23262d', '#2e323b', '#3d424d'].map(c => new THREE.Color(c))
const BONE = new THREE.Color(WORLD.bone)
const GLOW = new THREE.Color(...VOLT_GLOW)
const INK = new THREE.Color(WORLD.ink)

/** Faces meeting at more than this many degrees get an edge line. */
const EDGE_ANGLE = 30
/** Rounder meshes than this would come out as a scribble of lines, so they get none. */
const MAX_EDGE_TRIANGLES = 160

const edgeMaterial = new THREE.LineBasicMaterial({
  color: WORLD.volt,
  transparent: true,
  opacity: 0.45,
})

const _hsl = { h: 0, s: 0, l: 0 }

function shadeFor(color: THREE.Color) {
  color.getHSL(_hsl)
  if (_hsl.l > 0.85) return BONE
  const i = Math.min(SHADES.length - 1, Math.floor(_hsl.l * SHADES.length * 1.3))
  return SHADES[i]
}

function triangleCount(geometry: THREE.BufferGeometry) {
  return (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3
}

/**
 * Re-skin every mesh under `root` in the night-stage style. Returns an undo
 * function that restores the colours and removes the edge lines it added. Stops at any object with
 * `userData.keepColour`, for parts that must keep their own look (a mascot).
 */
export function applyStageTheme(root: THREE.Object3D) {
  const added: THREE.LineSegments[] = []
  const restore: (() => void)[] = []

  const visit = (obj: THREE.Object3D) => {
    if (obj.userData.keepColour) return
    if (obj instanceof THREE.Mesh) {
      const material = obj.material as THREE.Material & { color?: THREE.Color; toneMapped?: boolean }
      // Already-glowing parts (beacons, chips) are stage pieces: leave them be.
      if (material.color && material.toneMapped !== false) {
        const original = material.color.clone()
        restore.push(() => {
          material.color!.copy(original)
          material.toneMapped = true
          material.needsUpdate = true
        })
        if (material instanceof THREE.MeshBasicMaterial) {
          // Unlit accents: light ones glow, dark ones go ink.
          material.color.getHSL(_hsl)
          if (_hsl.l > 0.3) {
            material.color.copy(GLOW)
            material.toneMapped = false
          } else {
            material.color.copy(INK)
          }
        } else {
          material.color.copy(shadeFor(material.color))
          if (triangleCount(obj.geometry) <= MAX_EDGE_TRIANGLES) {
            const lines = new THREE.LineSegments(new THREE.EdgesGeometry(obj.geometry, EDGE_ANGLE), edgeMaterial)
            lines.raycast = () => {} // edges must never steal clicks from the floor or props
            obj.add(lines)
            added.push(lines)
          }
        }
        material.needsUpdate = true
      }
    }
    obj.children.forEach(visit)
  }
  visit(root)

  return () => {
    restore.forEach(undo => undo())
    for (const lines of added) {
      lines.parent?.remove(lines)
      lines.geometry.dispose()
    }
  }
}
