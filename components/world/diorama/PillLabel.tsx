import { Html } from '@react-three/drei'
import { htmlPortal } from '@/lib/world/htmlPortal'

interface PillLabelProps {
  position?: [number, number, number]
  text: string
  active?: boolean
}

export default function PillLabel({ position = [0, 0, 0], text, active = false }: PillLabelProps) {
  return (
    <Html position={position} center zIndexRange={[10, 0]} portal={htmlPortal}>
      <div
        style={{
          background: active ? '#d4ff3a' : 'rgba(11, 11, 13, 0.85)',
          borderLeft: '3px solid #d4ff3a',
          padding: '5px 12px 5px 10px',
          fontFamily: 'var(--font-mono), ui-monospace, monospace',
          fontSize: '11px',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: active ? '#0b0b0d' : '#f2f1ec',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          userSelect: 'none',
          transition: 'background 150ms, color 150ms',
        }}
      >
        {text}
      </div>
    </Html>
  )
}
