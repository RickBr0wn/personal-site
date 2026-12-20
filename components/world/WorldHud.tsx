'use client'

import { useEffect, useState } from 'react'
import { CHIP_COUNT, WORLD_NODES } from './worldConfig'
import { useGame, MAX_LIVES } from '@/lib/world/gameState'

const TOTAL = CHIP_COUNT

/** Collectible counter, plus a banner when the last chip is found. */
export default function WorldHud() {
  const found = useGame(s => s.collected.length)
  const lives = useGame(s => s.lives)
  // Count only ids still in the world, in case a saved id belongs to a project since removed.
  const explored = useGame(s => WORLD_NODES.filter(n => s.explored.includes(n.id)).length)
  const complete = found === TOTAL
  const [banner, setBanner] = useState(false)

  useEffect(() => {
    if (!complete) return
    setBanner(true)
    const id = setTimeout(() => setBanner(false), 5000)
    // If the run resets before the timer fires, hide the banner too, or it sticks.
    return () => {
      clearTimeout(id)
      setBanner(false)
    }
  }, [complete])

  return (
    <>
      <div className="fixed top-5 left-5 z-30 bg-ink/85 border-l-[3px] border-volt px-4 py-2 font-mono text-[11px] tracking-[0.25em] uppercase text-bone pointer-events-none">
        Data <span className="text-volt tabular-nums">{found}</span>/{TOTAL}
        {complete && <span className="ml-3 text-volt">100%</span>}
        <span className="ml-4">
          Explored <span className="text-volt tabular-nums">{explored}</span>/{WORLD_NODES.length}
          {explored === WORLD_NODES.length && <span className="ml-3 text-volt">100%</span>}
        </span>
        <span className="ml-4" aria-label={`${lives} of ${MAX_LIVES} lives`}>
          Lives
          {Array.from({ length: MAX_LIVES }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className={`inline-block w-2 h-2 ml-1.5 align-middle ${i < lives ? 'bg-volt' : 'border border-bone/40'}`}
            />
          ))}
        </span>
      </div>

      {complete && (
        <a
          href="mailto:info@rickbrown.co.uk"
          className="fixed top-[3.6rem] left-5 z-30 font-mono text-[10px] tracking-[0.25em] uppercase text-bone/60 hover:text-volt transition-colors"
        >
          Say hi: info@rickbrown.co.uk
        </a>
      )}

      {banner && (
        <div
          role="status"
          className="world-banner fixed z-50 top-1/4 left-1/2 -translate-x-1/2 text-center pointer-events-none"
        >
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-volt">All data found</p>
          <p className="font-display uppercase text-[clamp(3rem,10vw,7rem)] leading-none text-bone">Thanks for playing</p>
        </div>
      )}
    </>
  )
}
