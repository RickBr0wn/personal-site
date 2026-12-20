import type { Metadata } from 'next'
import { WipeLink } from '@/components/site/PageWipe'
import PlayWorldButton from '@/components/site/PlayWorldButton'
import SectionLabel from '@/components/site/SectionLabel'

export const metadata: Metadata = {
  title: 'About | Richard Brown',
  description: 'Richard Brown is a self-taught developer in the South East of England who makes games and apps in Unity, C#, TypeScript and Swift.',
}

// Character-sheet stats. Keep these factual: they read as claims.
const STATS: { label: string; value: string }[] = [
  { label: 'Makes', value: 'Games · Apps · Pots' },
  { label: 'Base', value: 'South East, UK' },
  { label: 'Main', value: 'Unity · C#' },
  { label: 'Off-hand', value: 'TypeScript · three.js · Swift' },
  { label: 'Training', value: 'Self-taught' },
  { label: 'Side quest', value: 'Pottery' },
]

export default function AboutPage() {
  return (
    <>
      <header className="mb-16">
        <p className="kin-in font-mono text-xs tracking-[0.3em] uppercase text-volt">Player profile</p>
        <h1
          className="kin-slam mt-3 font-display uppercase leading-[0.85] text-[clamp(4rem,13vw,9rem)]"
          style={{ animationDelay: '80ms' }}
        >
          Richard Brown
        </h1>
      </header>

      <div className="grid gap-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section aria-label="Stats">
          <SectionLabel index="01">Stats</SectionLabel>
          <dl className="border border-bone/10 divide-y divide-bone/10 bg-ink/70">
            {STATS.map(stat => (
              <div key={stat.label} className="flex items-baseline justify-between gap-6 px-5 py-3">
                <dt className="shrink-0 whitespace-nowrap font-mono text-[10px] tracking-[0.3em] uppercase text-bone/45">{stat.label}</dt>
                <dd className="font-mono text-sm text-right text-bone">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <SectionLabel index="02">Bio</SectionLabel>
          <div className="space-y-5 text-lg leading-relaxed text-bone/75">
            <p>
              I&apos;m Richard, a self-taught developer in the South East of England. I&apos;ve been a gamer my whole
              life, and making games is where all of this points: Unity and C# for the games themselves, TypeScript
              and three.js when they run in a browser.
            </p>
            <p>
              I also build web apps with Next.js, and iOS and macOS apps with Swift and SwiftUI. This site is one of
              them: the title screen and the world behind it run on React and three.js.
            </p>
            <p>
              Away from the screen I throw pots, which is where{' '}
              <WipeLink href="/dev" className="text-volt hover:text-bone transition-colors">
                Thrown
              </WipeLink>{' '}
              came from.
            </p>
          </div>
        </section>
      </div>

      <section className="mt-24">
        <SectionLabel index="03">Multiplayer</SectionLabel>
        <p className="font-mono text-xs tracking-[0.3em] uppercase text-bone/50">Say hi</p>
        <a
          href="mailto:info@rickbrown.co.uk"
          className="mt-2 inline-block font-display uppercase leading-none text-[clamp(2.25rem,7vw,5rem)] hover:text-volt transition-colors break-all"
        >
          info@rickbrown.co.uk
        </a>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <PlayWorldButton />
          <a
            href="https://github.com/RickBr0wn"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs tracking-[0.25em] uppercase text-bone/60 hover:text-volt transition-colors"
          >
            GitHub ↗
          </a>
        </div>
      </section>
    </>
  )
}
