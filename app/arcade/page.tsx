'use client'

import Arcade from '@/components/title/Arcade'
import { usePageWipe } from '@/components/site/PageWipe'
import SoundToggle from '@/components/site/SoundToggle'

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
        <SoundToggle />
      </header>
      <div className="flex-1 min-h-0 flex items-center justify-center px-4 pb-6">
        {/* Width capped by height too (plus the game tabs), so the whole screen and its HUD fit without scrolling. */}
        <Arcade onExit={exit} className="w-full max-w-[min(100%,calc((100dvh-170px)*0.8+36px))]" />
      </div>
    </div>
  )
}
