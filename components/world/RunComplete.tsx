'use client'

import { useEffect } from 'react'
import { CHIP_COUNT, WORLD_NODES } from './worldConfig'
import { game, useGame } from '@/lib/world/gameState'
import { useWorldMode } from '@/context/WorldModeContext'
import { usePageWipe } from '@/components/site/PageWipe'

const EMAIL = 'info@rickbrown.co.uk'
const GITHUB = 'https://github.com/RickBr0wn'

function formatTime(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** End card after the finale: the run's stats and a way to get in touch. */
export default function RunComplete() {
  const open = useGame(s => s.phase === 'ended')
  const time = useGame(s => (s.finishedAt === null ? 0 : s.finishedAt - s.startedAt))
  const caught = useGame(s => s.caught)
  const { toggle } = useWorldMode()
  const navigate = usePageWipe()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') game.dismissEnd()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  const stats = [
    ['Time', formatTime(time)],
    ['Data', `${CHIP_COUNT}/${CHIP_COUNT}`],
    ['Projects', `${WORLD_NODES.length}/${WORLD_NODES.length}`],
    ['Caught', String(caught)],
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-complete-title"
      onPointerDown={e => e.stopPropagation()}
      className="run-complete fixed z-50 inset-0 grid place-items-center bg-ink/60 backdrop-blur-sm px-5"
    >
      <div className="w-full max-w-[560px] bg-ink/95 border-t-4 border-volt text-bone px-6 py-8 md:px-12 md:py-12">
        <p className="font-mono text-[11px] tracking-[0.3em] uppercase text-volt">Run complete</p>
        <h2
          id="run-complete-title"
          className="mt-3 font-display uppercase leading-[0.9] text-[clamp(2.75rem,9vw,5rem)]"
        >
          Thanks for playing
        </h2>

        <dl className="mt-6 md:mt-8 grid grid-cols-4 gap-2">
          {stats.map(([label, value]) => (
            <div key={label} className="border border-bone/15 px-2 py-3 text-center">
              <dt className="font-mono text-[9px] tracking-[0.25em] uppercase text-bone/50">{label}</dt>
              <dd className="mt-1 font-mono text-lg tabular-nums text-volt">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-6 md:mt-8 font-mono text-sm leading-relaxed text-bone/70">
          You&apos;ve seen everything I&apos;ve made so far. If any of it sparked an idea, drop me a line.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <a
            href={`mailto:${EMAIL}`}
            className="flex-1 text-center bg-volt text-ink font-mono text-xs font-bold tracking-[0.2em] uppercase px-4 py-3 hover:bg-bone transition-colors"
          >
            Say hi
          </a>
          <a
            href={GITHUB}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center border border-bone/30 font-mono text-xs tracking-[0.2em] uppercase px-4 py-3 hover:border-volt hover:text-volt transition-colors"
          >
            GitHub
          </a>
        </div>
        <div className="mt-3 flex gap-3">
          <button
            onClick={() => game.dismissEnd()}
            className="flex-1 border border-bone/15 font-mono text-xs tracking-[0.2em] uppercase px-4 py-3 text-bone/70 hover:border-volt hover:text-volt transition-colors"
          >
            Keep exploring
          </button>
          <button
            onClick={() => navigate('/', toggle)}
            className="flex-1 border border-bone/15 font-mono text-xs tracking-[0.2em] uppercase px-4 py-3 text-bone/70 hover:border-volt hover:text-volt transition-colors"
          >
            Exit to title
          </button>
        </div>
      </div>
    </div>
  )
}
