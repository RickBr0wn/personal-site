import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'

const OFFSET = new THREE.Vector3(3, 8, 5)
const REACH = 22 // half the width of the area that gets shadows
const MAP_SIZE = 1024
const TEXEL = (REACH * 2) / MAP_SIZE

// The light's own axes: it moves in whole shadow-map pixels along these.
const TO_WORLD = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().lookAt(OFFSET, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)),
)
const TO_LIGHT = TO_WORLD.clone().invert()
const _p = new THREE.Vector3()

/**
 * The main light. Its shadows only cover the area around the player, and follow
 * them: covering the whole stage at once would make every shadow blurry. Moving
 * in whole shadow-map pixels stops shadow edges shimmering as the player walks.
 */
export default function SunLight({ characterRef }: { characterRef: React.RefObject<Group | null> }) {
  const light = useRef<THREE.DirectionalLight>(null)

  useFrame(() => {
    if (!light.current || !characterRef.current) return
    _p.copy(characterRef.current.position).applyQuaternion(TO_LIGHT)
    _p.x = Math.round(_p.x / TEXEL) * TEXEL
    _p.y = Math.round(_p.y / TEXEL) * TEXEL
    _p.applyQuaternion(TO_WORLD)
    light.current.position.copy(_p).add(OFFSET)
    // The target isn't in the scene, so nothing else updates its matrix.
    light.current.target.position.copy(_p)
    light.current.target.updateMatrixWorld()
  })

  return (
    <directionalLight
      ref={light}
      position={OFFSET}
      intensity={1.5}
      color="#e6ebff"
      castShadow
      shadow-mapSize={[MAP_SIZE, MAP_SIZE]}
      shadow-camera-far={60}
      shadow-camera-left={-REACH}
      shadow-camera-right={REACH}
      shadow-camera-top={REACH}
      shadow-camera-bottom={-REACH}
    />
  )
}
