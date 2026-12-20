'use client'

import { usePageWipe } from '@/components/site/PageWipe'
import { useWorldMode } from '@/context/WorldModeContext'

interface PlayWorldButtonProps {
  compact?: boolean
}

/** Drops the visitor straight into the 3D world from any page. Hidden with reduced motion, like the title menu. */
export default function PlayWorldButton({ compact = false }: PlayWorldButtonProps) {
  const navigate = usePageWipe()
  const { is3D, toggle, motionReduced } = useWorldMode()

  if (motionReduced) return null

  const play = () => {
    navigate('/', is3D ? undefined : toggle)
  }

  if (compact) {
    return (
      <button
        onClick={play}
        className="whitespace-nowrap font-mono text-[11px] tracking-[0.25em] uppercase text-ink bg-volt px-3 py-1.5 hover:bg-bone transition-colors"
      >
        ▶ Play
      </button>
    )
  }

  return (
    <button
      onClick={play}
      className="group inline-flex items-center gap-3 bg-volt text-ink font-mono text-xs font-bold tracking-[0.25em] uppercase px-5 py-3 hover:bg-bone transition-colors"
    >
      <span className="transition-transform group-hover:translate-x-1">▶</span>
      Play the world
    </button>
  )
}
