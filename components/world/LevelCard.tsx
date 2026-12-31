'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { WORLD_NODES, levelNumber, projectLinks } from './worldConfig'
import { useGame } from '@/lib/world/gameState'

/**
 * Full-height level card for the project the player is standing at. Lives in the
 * DOM, not the 3D scene, so it's crisp, accessible and easy to style. Walk away
 * or press Esc to close; E opens the project, R its source.
 */
export default function LevelCard() {
  const levelId = useGame(s => s.level)
  // The finale and the end card take the stage; the level card waits.
  const ceremony = useGame(s => s.phase === 'finale' || s.phase === 'ended')
  const [dismissed, setDismissed] = useState<string | null>(null)

  // Leaving a level forgets the dismissal, so coming back reopens the card. Adjusted
  // while rendering rather than in an effect, so there's no extra render pass.
  if (levelId === null && dismissed !== null) setDismissed(null)

  const index = WORLD_NODES.findIndex(n => n.id === levelId)
  const node = index >= 0 ? WORLD_NODES[index] : null
  const open = node !== null && dismissed !== node.id && !ceremony
  const links = node ? projectLinks(node) : null
  const primaryUrl = links?.primaryUrl ?? null
  const sourceUrl = links?.sourceUrl ?? null

  useEffect(() => {
    if (!open || !node) return
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (key === 'e' && primaryUrl) window.open(primaryUrl, '_blank', 'noopener,noreferrer')
      if (key === 'r' && sourceUrl) window.open(sourceUrl, '_blank', 'noopener,noreferrer')
      if (key === 'escape') setDismissed(node.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, node, primaryUrl, sourceUrl])

  if (!open || !node) return null

  const level = levelNumber(node.id)
  // A long word at full size would break in half on the desktop card.
  const longestWord = Math.max(...node.label.split(' ').map(word => word.length))
  const { primaryLabel, sourceLabel } = projectLinks(node)

  return (
    <aside
      key={node.id}
      aria-live="polite"
      aria-label={`Level ${level}: ${node.label}`}
      onPointerDown={e => e.stopPropagation()}
      className="level-card fixed z-40 inset-x-0 bottom-0 md:inset-x-auto md:right-0 md:top-0 md:w-[440px] bg-ink/92 backdrop-blur-md border-t-4 md:border-t-0 md:border-l-4 border-volt text-bone px-6 pt-6 pb-8 md:p-12 md:pt-20 flex flex-col md:justify-center"
    >
      {node.image && (
        <Image
          src={node.image.src}
          alt={node.image.alt}
          width={880}
          height={550}
          sizes="(min-width: 768px) 340px, 100vw"
          // Wider crop on phones, where the card shares the screen with the world. Very short
          // screens skip the picture, so the text and links always fit.
          className="mb-5 md:mb-8 w-full aspect-[5/2] md:aspect-[8/5] object-cover border border-bone/15 [@media(max-height:700px)]:hidden"
        />
      )}
      <p className="font-mono text-[11px] tracking-[0.3em] uppercase text-volt">
        Level {level} · {node.kind}
      </p>
      <h2
        className={`mt-3 font-display uppercase leading-[0.9] break-words ${
          longestWord > 9 ? 'text-[clamp(2.75rem,9vw,3.5rem)]' : 'text-[clamp(2.75rem,9vw,5rem)]'
        }`}
      >
        {node.label}
      </h2>
      <p className="mt-4 md:mt-6 font-mono text-sm leading-relaxed text-bone/70">{node.oneliner}</p>

      {node.stack.length > 0 && (
        <ul className="mt-5 md:mt-8 flex flex-wrap gap-2" aria-label="Stack">
          {node.stack.map(item => (
            <li key={item} className="font-mono text-[10px] tracking-[0.2em] uppercase border border-bone/20 px-2 py-1 text-bone/80">
              {item}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 md:mt-10 flex gap-3">
        {primaryUrl ? (
          <a
            href={primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center bg-volt text-ink font-mono text-xs font-bold tracking-[0.2em] uppercase px-4 py-3 hover:bg-bone transition-colors"
          >
            <span className="opacity-50 mr-2">[E]</span>
            {primaryLabel}
          </a>
        ) : (
          <p className="flex-1 font-mono text-xs tracking-[0.2em] uppercase text-bone/50 border border-bone/15 px-4 py-3 text-center">
            {node.status ?? 'Private repo'}
          </p>
        )}
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center border border-bone/30 font-mono text-xs tracking-[0.2em] uppercase px-4 py-3 hover:border-volt hover:text-volt transition-colors"
          >
            <span className="opacity-50 mr-2">[R]</span>
            {sourceLabel}
          </a>
        )}
      </div>

      <p className="mt-5 md:mt-8 font-mono text-[10px] tracking-[0.25em] uppercase text-bone/35">
        Walk away or Esc to close
      </p>
    </aside>
  )
}
