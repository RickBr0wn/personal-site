'use client'

import { WipeLink } from '@/components/site/PageWipe'
import { usePathname } from 'next/navigation'
import PlayWorldButton from '@/components/site/PlayWorldButton'
import SoundToggle from '@/components/site/SoundToggle'

const links = [
  { href: '/dev', label: 'Projects' },
  { href: '/about', label: 'About' },
]

export default function Nav() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 bg-ink/85 backdrop-blur-md border-b border-bone/10">
      <nav className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between font-mono text-[11px] tracking-[0.25em] uppercase">
        <WipeLink href="/" className="whitespace-nowrap text-bone/70 hover:text-bone transition-colors">
          <span className="text-volt">RB</span>
          <span className="hidden sm:inline"> / Richard Brown</span>
        </WipeLink>
        <div className="flex items-center gap-5 sm:gap-7">
          {links.map(({ href, label }) => {
            const active = pathname === href
            return (
              <WipeLink
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`transition-colors ${active ? 'text-volt' : 'text-bone/55 hover:text-bone'}`}
              >
                {label}
              </WipeLink>
            )
          })}
          <SoundToggle compact />
          <PlayWorldButton compact />
        </div>
      </nav>
    </header>
  )
}
