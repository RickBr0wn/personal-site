import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'
import { feel, damp } from '@/lib/world/feel'

// Fixed world-space offset: above and slightly south so the character can walk toward camera.
const CAMERA_OFFSET = new THREE.Vector3(0, 3.5, 8)
const FOLLOW_RATE = 4
const LOOK_AHEAD = 0.4 // seconds of velocity to lead the camera by
const BASE_FOV = 60
const MAX_SPEED = 5
// Reduced motion: a slower follow, and a cut instead of a swoop when the player teleports.
const CALM_FOLLOW_RATE = 3
const TELEPORT_DISTANCE = 3 // further than any dash can cover in one frame

const _targetPos = new THREE.Vector3()
const _lookAt = new THREE.Vector3()
const _ahead = new THREE.Vector3()

/** Cheap smooth noise in -1..1 from a few out-of-phase sines. */
function noise(t: number, seed: number) {
  return (Math.sin(t * 1.0 + seed) + Math.sin(t * 2.3 + seed * 1.7) * 0.5 + Math.sin(t * 4.1 + seed * 2.9) * 0.25) / 1.75
}

interface CameraRigProps {
  characterRef: React.RefObject<Group | null>
  /**
   * For visitors who ask for reduced motion: no shake, zoom or look-ahead, and the view slides
   * without turning. Long trips (a respawn, the finale) cut rather than sweep across the map.
   */
  calm: boolean
}

export default function CameraRig({ characterRef, calm }: CameraRigProps) {
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  const lead = useRef(new THREE.Vector3()).current
  const focusBlend = useRef(0)
  const focusPoint = useRef(new THREE.Vector3()).current
  const focusWide = useRef(0)
  const calmLook = useRef(new THREE.Vector3()).current
  // Where the player was last frame and whether the shot was wide; null means cut to the first frame.
  const calmLast = useRef<{ x: number; z: number; wide: boolean } | null>(null)

  useFrame(({ clock }, delta) => {
    if (!characterRef.current) return
    const dt = Math.min(delta, 1 / 20)
    const charPos = characterRef.current.position
    const speedFactor = calm ? 0 : Math.min(feel.speed / MAX_SPEED, 1)

    // Lead the camera toward where the player is heading, smoothed so it doesn't jitter.
    _ahead.set(feel.vx, 0, feel.vz).multiplyScalar(calm ? 0 : LOOK_AHEAD)
    lead.lerp(_ahead, damp(3, dt))

    const isWide = feel.focus?.wide ?? false
    const last = calmLast.current
    const cut =
      calm &&
      (!last ||
        last.wide !== isWide ||
        Math.hypot(charPos.x - last.x, charPos.z - last.z) > TELEPORT_DISTANCE)
    calmLast.current = calm ? { x: charPos.x, z: charPos.z, wide: isWide } : null

    // Ease in toward an open level: frame the midpoint of player and project, a bit closer.
    if (feel.focus) focusPoint.set(feel.focus.x, feel.focus.y ?? 0, feel.focus.z)
    focusBlend.current += ((feel.focus ? 1 : 0) - focusBlend.current) * (cut ? 1 : damp(3, dt))
    focusWide.current += ((isWide ? 1 : 0) - focusWide.current) * (cut ? 1 : damp(2, dt))
    const fb = focusBlend.current
    const wide = focusWide.current
    // A wide focus (the finale) leans toward the focus point, but keeps the player in shot.
    const pull = 0.5 + wide * 0.2

    // Pull back a little at speed so running feels faster and you see further.
    const distance = (1 + speedFactor * 0.12) * (1 - fb * 0.25 + wide * 0.9)
    _targetPos.copy(CAMERA_OFFSET).multiplyScalar(distance).add(charPos).addScaledVector(lead, 0.6)
    _targetPos.x += (focusPoint.x - charPos.x) * pull * fb
    _targetPos.z += (focusPoint.z - charPos.z) * pull * fb

    _lookAt.set(charPos.x + lead.x, charPos.y + 1, charPos.z + lead.z)
    _lookAt.x += (focusPoint.x - charPos.x) * pull * fb
    _lookAt.z += (focusPoint.z - charPos.z) * pull * fb
    _lookAt.y += focusPoint.y * 0.5 * fb

    if (calm) {
      // Ease the aim at the same rate as the position. If only the position lagged, the view
      // would swivel every time the player set off or stopped.
      const follow = cut ? 1 : damp(CALM_FOLLOW_RATE, dt)
      camera.position.lerp(_targetPos, follow)
      calmLook.lerp(_lookAt, follow)
      camera.lookAt(calmLook)
    } else {
      camera.position.lerp(_targetPos, damp(FOLLOW_RATE, dt))
      camera.lookAt(_lookAt)
    }

    // Trauma-based shake: strength is trauma squared, so small bumps stay subtle.
    const shake = calm ? 0 : feel.trauma * feel.trauma
    if (shake > 0.0001) {
      const t = clock.getElapsedTime() * 22
      camera.position.x += noise(t, 1) * shake * 0.35
      camera.position.y += noise(t, 2) * shake * 0.25
      camera.rotateZ(noise(t, 3) * shake * 0.04)
    }
    feel.trauma = Math.max(0, feel.trauma - dt * 1.6)

    // Widen the lens with speed, and punch it on a dash.
    const fov = BASE_FOV + speedFactor * 4 + (calm ? 0 : feel.dashKick * 8)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov += (fov - camera.fov) * damp(8, dt)
      camera.updateProjectionMatrix()
    }
    feel.dashKick *= Math.exp(-6 * dt)
  })

  return null
}
