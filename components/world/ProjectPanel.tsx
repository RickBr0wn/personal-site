'use client'

import { useEffect } from 'react'
import { Html } from '@react-three/drei'
import type { ProjectNodeData } from './worldConfig'

export default function ProjectPanel({ node }: { node: ProjectNodeData }) {
  const hasLiveSite = node.live !== node.github

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e') {
        const url = hasLiveSite ? node.live : node.github
        window.open(url, '_blank', 'noopener,noreferrer')
      }
      if (e.key.toLowerCase() === 'r' && hasLiveSite) {
        window.open(node.github, '_blank', 'noopener,noreferrer')
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [node, hasLiveSite])

  return (
    <Html position={[0, 3.5, 0]} center zIndexRange={[10, 0]}>
      <div
        style={{
          width: '230px',
          pointerEvents: 'all',
          background: 'rgba(11, 11, 13, 0.92)',
          border: '1px solid rgba(242, 241, 236, 0.15)',
          borderTop: '3px solid #d4ff3a',
          padding: '14px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          fontFamily: 'var(--font-mono), ui-monospace, monospace',
        }}
        onPointerDown={e => e.stopPropagation()}
      >
        <p style={{ fontFamily: 'var(--font-anton), Impact, sans-serif', fontSize: '22px', lineHeight: 1, textTransform: 'uppercase', letterSpacing: '0.02em', color: '#f2f1ec', marginBottom: '8px' }}>
          {node.label}
        </p>
        <p style={{ fontSize: '11px', color: 'rgba(242, 241, 236, 0.65)', lineHeight: 1.5, marginBottom: '12px' }}>
          {node.oneliner}
        </p>
        <div style={{ display: 'flex', gap: '6px' }}>
          <a
            href={hasLiveSite ? node.live : node.github}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: '10px',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              padding: '6px 8px',
              background: '#d4ff3a',
              color: '#0b0b0d',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <span style={{ opacity: 0.5, fontSize: '10px', marginRight: '3px' }}>[E]</span>
            {hasLiveSite ? (node.liveLabel ?? 'Live') : 'Visit'}
          </a>
          {hasLiveSite && (
            <a
              href={node.github}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: '10px',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                padding: '6px 8px',
                border: '1px solid rgba(242, 241, 236, 0.3)',
                color: '#f2f1ec',
                textDecoration: 'none',
              }}
            >
              <span style={{ opacity: 0.5, fontSize: '10px', marginRight: '3px' }}>[R]</span>
              {node.githubLabel ?? 'GitHub'}
            </a>
          )}
        </div>
      </div>
    </Html>
  )
}
