'use client'

import { useEffect, useState } from 'react'

const STORAGE_KEY = 'rick-controls-hint-seen-v2'

export default function ControlsHint() {
  // Only mounted once the world is open, after hydration, so storage can be read here.
  const [visible, setVisible] = useState(() => !localStorage.getItem(STORAGE_KEY))

  useEffect(() => {
    if (!visible) return
    localStorage.setItem(STORAGE_KEY, '1')

    const hide = () => setVisible(false)
    const timer = setTimeout(hide, 5500)

    const handleInteract = () => hide()
    window.addEventListener('keydown', handleInteract, { once: true })
    window.addEventListener('pointerdown', handleInteract, { once: true })

    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', handleInteract)
      window.removeEventListener('pointerdown', handleInteract)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '80px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 100,
        background: 'rgba(11, 11, 13, 0.88)',
        borderLeft: '3px solid #d4ff3a',
        padding: '10px 20px',
        fontFamily: 'var(--font-mono), ui-monospace, monospace',
        fontSize: '11px',
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        color: '#f2f1ec',
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
        boxShadow: '0 4px 16px rgba(0,0,0,0.14)',
        animation: 'hintIn 0.4s ease',
      }}
    >
      WASD to move · Space to dash · click to walk, double-click to dash
      <style>{`
        @keyframes hintIn {
          from { opacity: 0; transform: translateX(-50%) translateY(6px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </div>
  )
}
