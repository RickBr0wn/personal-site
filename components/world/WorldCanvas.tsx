'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { Preload, KeyboardControls } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import type { Group } from 'three'
import Floor from './Floor'
import Character from './Character'
import CameraRig from './CameraRig'
import Collectible from './Collectible'
import SpeechBubble from './SpeechBubble'
import { WORLD_NODES, CHIP_COUNT, scatterChips, SPEECH_LINES, INTRO_LINE, FIRST_CATCH_LINE, RESPAWN_LINE, HELP_LINES } from './worldConfig'
import { game } from '@/lib/world/gameState'
import { feel, playerCommands } from '@/lib/world/feel'
import Monoliths from './Monoliths'
import Blocks from './Blocks'
import Fence from './Fence'
import Skyline from './Skyline'
import Monument from './Monument'
import Finale from './Finale'
import Path from './Path'
import Dust from './Dust'
import Fireflies from './Fireflies'
import PatrolBots from './PatrolBots'
import { DIORAMAS } from './diorama'
import { WORLD } from '@/lib/world/palette'

const keyMap = [
  { name: 'forward', keys: ['ArrowUp', 'KeyW'] },
  { name: 'back', keys: ['ArrowDown', 'KeyS'] },
  { name: 'left', keys: ['ArrowLeft', 'KeyA'] },
  { name: 'right', keys: ['ArrowRight', 'KeyD'] },
  // Not Shift: it fires on screenshot shortcuts like Cmd+Shift+4.
  { name: 'dash', keys: ['Space'] },
]

const CRY_COOLDOWN_MS = 5000

export default function WorldCanvas() {
  const characterRef = useRef<Group>(null)
  const walkTarget = useRef<THREE.Vector3 | null>(null)
  const dashRequest = useRef(false)
  const [activeSpeechLine, setActiveSpeechLine] = useState<string | null>(null)
  const speechTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Bloom is a full-screen pass; skip it on touch devices to protect phone frame rates.
  const [effects] = useState(() => !window.matchMedia('(pointer: coarse)').matches)
  // A fresh layout each time the world opens.
  const [chips] = useState(() => scatterChips())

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

  // Opening the world starts the run clock; leaving resets the run, so re-entering starts a fresh hunt.
  useEffect(() => {
    game.start()
    // Dev only: drive the run from the console, e.g. to replay the finale.
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __game: typeof game }).__game = game
    return () => {
      if (speechTimeout.current) clearTimeout(speechTimeout.current)
      game.reset()
      feel.focus = null
      feel.invulnerable = 0
      playerCommands.knock = null
      playerCommands.warp = false
    }
  }, [])

  // When the current informative line ends, and when the player last cried for help.
  const infoUntil = useRef(0)
  const lastCry = useRef(-Infinity)

  const showLine = useCallback((line: string, durationMs = 4500) => {
    if (speechTimeout.current) clearTimeout(speechTimeout.current)
    // The final chip triggers the completion banner instead, which would sit on top of a bubble.
    if (game.get().collected.length === CHIP_COUNT) {
      setActiveSpeechLine(null)
      return
    }
    setActiveSpeechLine(line)
    speechTimeout.current = setTimeout(() => setActiveSpeechLine(null), durationMs)
    infoUntil.current = performance.now() + durationMs
  }, [])

  // A shout for help when a bot gives chase. Never cuts off a line that tells the
  // player something, and at most one every few seconds so a crowd can't spam it.
  // Returns whether the cry was shown, so the bot that heard it can answer.
  const handleSpotted = useCallback(() => {
    const now = performance.now()
    if (now < infoUntil.current || now - lastCry.current < CRY_COOLDOWN_MS) return false
    if (game.get().collected.length === CHIP_COUNT) return false
    lastCry.current = now
    if (speechTimeout.current) clearTimeout(speechTimeout.current)
    setActiveSpeechLine(HELP_LINES[Math.floor(Math.random() * HELP_LINES.length)])
    speechTimeout.current = setTimeout(() => setActiveSpeechLine(null), 1800)
    return true
  }, [])

  // Explain the bots on the first catch, and say where you've gone on a respawn.
  const caughtOnce = useRef(false)
  const handleCaught = useCallback(
    (respawned: boolean) => {
      if (respawned) showLine(RESPAWN_LINE)
      else if (!caughtOnce.current) showLine(FIRST_CATCH_LINE)
      caughtOnce.current = true
    },
    [showLine],
  )

  // Tell the player about the chips once they've had a moment to look around.
  useEffect(() => {
    const id = setTimeout(() => {
      if (game.get().collected.length === 0) showLine(INTRO_LINE, 6500)
    }, 1000)
    return () => clearTimeout(id)
  }, [showLine])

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
        <Skyline />
        <Floor onFloorClick={handleFloorClick} onFloorDoubleClick={handleFloorDoubleClick} />
        <Path />
        <Fence />
        <Monoliths />
        <Blocks />
        <Fireflies />
        <Monument />
        <Finale />
        <Character characterRef={characterRef} walkTarget={walkTarget} dashRequest={dashRequest} />
        <CameraRig characterRef={characterRef} />
        <PatrolBots characterRef={characterRef} onCaught={handleCaught} onSpotted={handleSpotted} />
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
        {chips.map(chip => (
          <Collectible
            key={chip.id}
            data={chip}
            characterRef={characterRef}
            // collect() has already run, so the count is this chip's place in the pickup order.
            onCollect={() => showLine(SPEECH_LINES[game.get().collected.length - 1] ?? '')}
          />
        ))}
        {activeSpeechLine && (
          <SpeechBubble targetRef={characterRef} line={activeSpeechLine} />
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
