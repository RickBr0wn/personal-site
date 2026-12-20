'use client'

import { useRef, useState, useCallback, useEffect, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Preload, KeyboardControls, useGLTF } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import type { Group } from 'three'
import Floor from './Floor'
import Character from './Character'
import CameraRig from './CameraRig'
import SpeechNode from './SpeechNode'
import SpeechBubble from './SpeechBubble'
import { WORLD_NODES, SPEECH_NODES, SPEECH_LINES } from './worldConfig'
import Trees from './Trees'
import Rocks from './Rocks'
import Fence from './Fence'
import Hills from './Hills'
import Landmark from './Landmark'
import Path from './Path'
import Dust from './Dust'
import Fireflies from './Fireflies'
import { DIORAMAS } from './diorama'
import { WORLD } from '@/lib/world/palette'

useGLTF.preload('/character.glb')

const keyMap = [
  { name: 'forward', keys: ['ArrowUp', 'KeyW'] },
  { name: 'back', keys: ['ArrowDown', 'KeyS'] },
  { name: 'left', keys: ['ArrowLeft', 'KeyA'] },
  { name: 'right', keys: ['ArrowRight', 'KeyD'] },
  { name: 'dash', keys: ['Space', 'ShiftLeft', 'ShiftRight'] },
]

const shuffled = [...SPEECH_LINES].sort(() => Math.random() - 0.5)

export default function WorldCanvas() {
  const characterRef = useRef<Group>(null)
  const walkTarget = useRef<THREE.Vector3 | null>(null)
  const dashRequest = useRef(false)
  const [activeSpeechLine, setActiveSpeechLine] = useState<string | null>(null)
  const speechQueue = useRef<string[]>(shuffled)
  const speechIndex = useRef(0)
  const speechTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isBubbleActive = useRef(false)
  // Bloom is a full-screen pass; skip it on touch devices to protect phone frame rates.
  const [effects] = useState(() => !window.matchMedia('(pointer: coarse)').matches)

  const handleFloorClick = (point: THREE.Vector3) => {
    walkTarget.current = new THREE.Vector3(point.x, 0, point.z)
  }

  // Double-click (or double-tap) dashes toward the clicked point.
  const handleFloorDoubleClick = (point: THREE.Vector3) => {
    walkTarget.current = new THREE.Vector3(point.x, 0, point.z)
    dashRequest.current = true
  }

  const handleWalkTo = (pos: THREE.Vector3) => {
    walkTarget.current = pos
  }

  useEffect(() => {
    return () => { if (speechTimeout.current) clearTimeout(speechTimeout.current) }
  }, [])

  const handleSpeechTrigger = useCallback(() => {
    if (isBubbleActive.current) return
    if (speechIndex.current >= speechQueue.current.length) {
      speechQueue.current = [...SPEECH_LINES].sort(() => Math.random() - 0.5)
      speechIndex.current = 0
    }
    const line = speechQueue.current[speechIndex.current++]
    isBubbleActive.current = true
    setActiveSpeechLine(line)
    speechTimeout.current = setTimeout(() => {
      setActiveSpeechLine(null)
      isBubbleActive.current = false
    }, 4000)
  }, [])

  return (
    <KeyboardControls map={keyMap}>
      <Canvas
        shadows
        camera={{ fov: 60, near: 0.1, far: 150, position: [0, 5, 10] }}
        gl={{ antialias: true }}
        style={{ width: '100%', height: '100%' }}
      >
        <color attach="background" args={[WORLD.sky]} />
        <fog attach="fog" args={[WORLD.fog, 18, 52]} />
        <ambientLight intensity={0.7} color="#c9d2e6" />
        <hemisphereLight args={['#8b97b8', WORLD.ink, 0.6]} />
        {/* Lime back light gives the character and dioramas a rim against the dark. */}
        <directionalLight position={[-4, 6, -8]} intensity={1.4} color={WORLD.volt} />
        <directionalLight
          position={[3, 8, 5]}
          intensity={1.5}
          color="#e6ebff"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-far={60}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
        />
        <Hills />
        <Floor onFloorClick={handleFloorClick} onFloorDoubleClick={handleFloorDoubleClick} />
        <Path />
        <Fence />
        <Trees />
        <Rocks />
        <Fireflies />
        <Landmark />
        <Suspense fallback={null}>
          <Character characterRef={characterRef} walkTarget={walkTarget} dashRequest={dashRequest} />
        </Suspense>
        <CameraRig characterRef={characterRef} />
        <Dust />
        {WORLD_NODES.map(node => {
          const Diorama = DIORAMAS[node.id]
          return (
            <Diorama
              key={node.id}
              node={node}
              characterRef={characterRef}
              onWalkTo={handleWalkTo}
            />
          )
        })}
        {SPEECH_NODES.map(node => (
          <SpeechNode
            key={node.id}
            node={node}
            characterRef={characterRef}
            onTrigger={handleSpeechTrigger}
          />
        ))}
        {activeSpeechLine && (
          <SpeechBubble characterRef={characterRef} line={activeSpeechLine} />
        )}
        {effects && (
          <EffectComposer>
            <Bloom mipmapBlur intensity={0.9} luminanceThreshold={1} luminanceSmoothing={0.2} />
            <Vignette offset={0.3} darkness={0.6} />
          </EffectComposer>
        )}
        <Preload all />
      </Canvas>
    </KeyboardControls>
  )
}
