import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { htmlPortal } from '@/lib/world/htmlPortal'
import * as THREE from 'three'
import type { Group } from 'three'

interface SpeechBubbleProps {
  /** The object the bubble floats above: the player, or a patrol bot. */
  targetRef: React.RefObject<Group | null>
  line: string
  /** Height above the target's feet. */
  height?: number
  /** Border colour, so it's clear who is talking. */
  accent?: string
  minWidth?: number
}

export default function SpeechBubble({
  targetRef,
  line,
  height = 3,
  accent = 'rgba(212, 255, 58, 0.6)',
  minWidth = 180,
}: SpeechBubbleProps) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!targetRef.current || !groupRef.current) return
    groupRef.current.position.copy(targetRef.current.position)
  })

  return (
    <group ref={groupRef}>
      <Html position={[0, height, 0]} center zIndexRange={[20, 0]} portal={htmlPortal}>
        <div style={{ position: 'relative', pointerEvents: 'none' }}>
          <div
            style={{
              minWidth: `${minWidth}px`,
              maxWidth: '220px',
              background: 'rgba(11, 11, 13, 0.92)',
              border: `1px solid ${accent}`,
              padding: '10px 14px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
              animation: 'speechFadeIn 0.25s ease',
            }}
          >
            <p style={{ fontFamily: 'var(--font-mono), ui-monospace, monospace', fontSize: '11px', color: '#f2f1ec', lineHeight: 1.5, margin: 0 }}>{line}</p>
            <div style={{
              position: 'absolute',
              bottom: '-9px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '9px solid transparent',
              borderRight: '9px solid transparent',
              borderTop: `9px solid ${accent}`,
            }} />
            <div style={{
              position: 'absolute',
              bottom: '-7px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '8px solid transparent',
              borderRight: '8px solid transparent',
              borderTop: '8px solid #0b0b0d',
            }} />
          </div>
        </div>
        <style>{`
          @keyframes speechFadeIn {
            from { opacity: 0; transform: translateY(6px); }
            to   { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </Html>
    </group>
  )
}
