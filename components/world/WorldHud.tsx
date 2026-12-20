'use client'

import { useEffect } from 'react'
import { CHIP_COUNT, WORLD_NODES } from './worldConfig'
import { game, useGame, MAX_LIVES, exploredCount, type GameState } from '@/lib/world/gameState'
import { play } from '@/lib/sound'

/** Plays a sound for each thing that happens in the world, read from changes to the game state. */
function useWorldSounds() {
  useEffect(() => {
    let before: GameState = game.get()
    return game.subscribe(() => {
      const now = game.get()
      if (now.phase === 'finale' && before.phase === 'playing') play('fanfare')
      else if (now.cheer && now.cheer !== before.cheer) play('level')
      else if (now.collected.length > before.collected.length) play('collect')
      else if (now.explored.length > before.explored.length) play('beam')
      if (now.caught > before.caught) play('die')
      before = now
    })
  }, [])
}

const TOTAL = CHIP_COUNT

/** Chip and project counters, lives, and a banner when one of the two goals is finished. */
export default function WorldHud() {
  useWorldSounds()
  const found = useGame(s => s.collected.length)
  const lives = useGame(s => s.lives)
  const explored = useGame(exploredCount)
  const cheer = useGame(s => s.cheer)
  const finished = useGame(s => s.phase === 'free')
  const complete = found === TOTAL

  // Each cheer shows for a few seconds, then clears itself.
  useEffect(() => {
    if (!cheer) return
    const id = setTimeout(() => game.clearCheer(), 4500)
    return () => clearTimeout(id)
  }, [cheer])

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

      {finished && (
        <a
          href="mailto:info@rickbrown.co.uk"
          className="fixed top-[3.6rem] left-5 z-30 font-mono text-[10px] tracking-[0.25em] uppercase text-bone/60 hover:text-volt transition-colors"
        >
          Say hi: info@rickbrown.co.uk
        </a>
      )}

      {cheer && (
        <div
          key={cheer.title}
          role="status"
          className="world-banner fixed z-50 top-1/4 left-1/2 -translate-x-1/2 text-center pointer-events-none"
        >
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-volt">{cheer.title}</p>
          <p className="font-display uppercase text-[clamp(2.5rem,8vw,6rem)] leading-none text-bone">{cheer.line}</p>
        </div>
      )}
    </>
  )
}
