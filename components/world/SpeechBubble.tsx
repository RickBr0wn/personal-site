import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { htmlPortal } from '@/lib/world/htmlPortal'
import * as THREE from 'three'
import type { Group } from 'three'

interface SpeechBubbleProps {
  characterRef: React.RefObject<Group | null>
  line: string
}

export default function SpeechBubble({ characterRef, line }: SpeechBubbleProps) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!characterRef.current || !groupRef.current) return
    groupRef.current.position.copy(characterRef.current.position)
  })

  return (
    <group ref={groupRef}>
      <Html position={[0, 3, 0]} center zIndexRange={[20, 0]} portal={htmlPortal}>
        <div style={{ position: 'relative', pointerEvents: 'none' }}>
          <div
            style={{
              minWidth: '180px',
              maxWidth: '220px',
              background: 'rgba(11, 11, 13, 0.92)',
              border: '1px solid rgba(212, 255, 58, 0.6)',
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
              borderTop: '9px solid rgba(212, 255, 58, 0.6)',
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
