import type { Metadata } from 'next'
import Link from 'next/link'
import SectionLabel from '@/components/site/SectionLabel'

export const metadata: Metadata = {
  title: 'Perkolate support | Richard Brown',
  description: 'Help with Perkolate, the menu bar app that keeps your Mac awake, and how to get in touch.',
}

const linkClass = 'text-volt hover:text-bone transition-colors'

// Perkolate's App Store listing links here, so keep this URL working.
export default function PerkolateSupportPage() {
  return (
    <article className="max-w-2xl">
      <header className="mb-14">
        <p className="font-mono text-xs tracking-[0.3em] uppercase text-volt">Perkolate for Mac</p>
        <h1 className="mt-3 font-display uppercase leading-[0.9] text-[clamp(3rem,9vw,6rem)]">Support</h1>
      </header>

      <div className="space-y-12 text-lg leading-relaxed text-bone/75">
        <section>
          <SectionLabel index="01">Get in touch</SectionLabel>
          <p>
            Email{' '}
            <a href="mailto:info@rickbrown.co.uk?subject=Perkolate%20support" className={linkClass}>
              info@rickbrown.co.uk
            </a>{' '}
            with questions, problems or ideas. If something isn&apos;t working, include your macOS version and your
            Perkolate version, which is under About in the menu.
          </p>
        </section>

        <section>
          <SectionLabel index="02">I can&apos;t see the coffee pot</SectionLabel>
          <p>
            Perkolate lives in the menu bar at the top of your screen and has no Dock icon. If the menu bar is full, or
            your Mac has a notch, the pot can be hidden. Look behind the arrow in the menu bar if there is one, or quit
            another menu bar app to make room.
          </p>
        </section>

        <section>
          <SectionLabel index="03">My Mac still goes to sleep</SectionLabel>
          <p>
            Perkolate stops your Mac going to sleep when it&apos;s idle. It can&apos;t keep it awake when you close the
            lid or choose Sleep from the Apple menu. Otherwise, check these:
          </p>
          <ul className="mt-4 list-disc space-y-3 pl-5 marker:text-volt">
            <li>The pot is full. If it&apos;s an outline, Perkolate is off or the session has ended.</li>
            <li>
              Only the screen goes dark? Switch on <strong className="text-bone">Keep display on</strong> in the menu.
            </li>
            <li>
              With <strong className="text-bone">Pause while locked</strong> on, your Mac can sleep while the screen is
              locked.
            </li>
            <li>
              With <strong className="text-bone">Turn off at 20% battery</strong> on, Perkolate switches off when a
              laptop running on battery drops to 20%.
            </li>
          </ul>
        </section>

        <section>
          <SectionLabel index="04">I don&apos;t get a notification</SectionLabel>
          <p>
            Perkolate asks to send notifications the first time you start a timed session. If you said no, open System
            Settings, choose Notifications, then Perkolate, and allow them.
          </p>
        </section>

        <section>
          <SectionLabel index="05">The keyboard shortcut does nothing</SectionLabel>
          <p>
            Control-Option-Command-C is off until you switch it on in Perkolate&apos;s settings. If macOS refuses it,
            another app is probably using the same shortcut.
          </p>
        </section>

        <section>
          <SectionLabel index="06">It won&apos;t launch at login</SectionLabel>
          <p>
            macOS has the final say. Open System Settings, choose General, then Login Items, and check that Perkolate is
            allowed.
          </p>
        </section>

        <section>
          <SectionLabel index="07">Requirements and privacy</SectionLabel>
          <p>
            Perkolate needs macOS 13 or later. It collects no data: read the{' '}
            <Link href="/perkolate/privacy" className={linkClass}>
              privacy policy
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  )
}
