'use client'

import Arcade from '@/components/title/Arcade'
import { usePageWipe } from '@/components/site/PageWipe'

/** The title screen's shooter on its own screen, for phones and narrow windows. Sits above the title on the wipe map. */
export default function ArcadePage() {
  const navigate = usePageWipe()
  const exit = () => navigate('/')

  return (
    <div className="fixed inset-0 bg-ink text-bone flex flex-col select-none">
      <header className="flex items-center justify-between px-5 py-4 font-mono text-[11px] tracking-[0.25em] uppercase">
        <button onClick={exit} className="text-bone/70 hover:text-volt transition-colors">
          <span className="text-volt">◀</span> Title
        </button>
        <span className="text-volt">Defend the grid</span>
      </header>
      <Arcade onExit={exit} className="flex-1 mx-3 border border-volt/30" />
      <p className="px-5 py-4 text-center font-mono text-[11px] tracking-[0.25em] uppercase text-bone/40">
        <span className="[@media(pointer:coarse)]:hidden">← → move · Space fire · Esc exit</span>
        <span className="hidden [@media(pointer:coarse)]:inline">Hold and drag to move and fire</span>
      </p>
    </div>
  )
}
