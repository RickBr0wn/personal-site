'use client'

import { sound, useSoundOn } from '@/lib/sound'

interface SoundToggleProps {
  className?: string
  /** Show only the note icon on small screens, where the 3D world's HUD is short of room. */
  compact?: boolean
}

/** Turns the site's sound effects on and off. Off until the visitor turns it on; the choice is remembered. */
export default function SoundToggle({ className = '', compact = false }: SoundToggleProps) {
  const on = useSoundOn()

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      onClick={e => {
        sound.toggle()
        // Drop focus so Space and Enter go back to the menu and the arcade.
        e.currentTarget.blur()
      }}
      className={`whitespace-nowrap font-mono text-[11px] tracking-[0.25em] uppercase transition-colors ${
        on ? 'text-volt hover:text-bone' : 'text-bone/55 hover:text-bone'
      } ${className}`}
    >
      <span aria-hidden>♪</span>
      <span aria-hidden className={compact ? 'max-sm:hidden' : undefined}>
        {' '}
        Sound {on ? 'on' : 'off'}
      </span>
    </button>
  )
}
