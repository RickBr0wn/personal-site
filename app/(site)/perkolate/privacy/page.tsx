import type { Metadata } from 'next'
import SectionLabel from '@/components/site/SectionLabel'

export const metadata: Metadata = {
  title: 'Perkolate privacy policy | Richard Brown',
  description: 'Perkolate, the menu bar app that keeps your Mac awake, collects no data.',
}

// Perkolate's About screen and App Store listing link here, so keep this URL working.
// Update the text and the date if the app ever starts collecting or sending anything.
export default function PerkolatePrivacyPage() {
  return (
    <article className="max-w-2xl">
      <header className="mb-14">
        <p className="font-mono text-xs tracking-[0.3em] uppercase text-volt">Perkolate for Mac</p>
        <h1 className="mt-3 font-display uppercase leading-[0.9] text-[clamp(3rem,9vw,6rem)]">Privacy policy</h1>
        <p className="mt-5 font-mono text-xs text-bone/50">Last updated 30 December 2026</p>
      </header>

      <div className="space-y-12 text-lg leading-relaxed text-bone/75">
        <section>
          <SectionLabel index="01">The short version</SectionLabel>
          <p>
            Perkolate doesn&apos;t collect, store or share any personal data. It has no accounts, analytics, adverts or
            tracking, and it makes no network connections.
          </p>
        </section>

        <section>
          <SectionLabel index="02">What stays on your Mac</SectionLabel>
          <p>
            Your settings, such as the last duration you picked, are saved on your Mac. Perkolate also checks the
            battery level and whether the screen is locked, so it can switch off or pause when you ask it to. None of
            this is sent to me or anyone else.
          </p>
        </section>

        <section>
          <SectionLabel index="03">Apple</SectionLabel>
          <p>
            If you download Perkolate from the Mac App Store, Apple handles the download under its own privacy policy.
            If you&apos;ve chosen to share analytics with app developers in your Mac&apos;s settings, Apple may pass on
            crash reports and usage figures that don&apos;t identify you.
          </p>
        </section>

        <section>
          <SectionLabel index="04">If you email me</SectionLabel>
          <p>
            I&apos;ll use your address and message only to reply. Ask me to delete them at any time and I will.
          </p>
        </section>

        <section>
          <SectionLabel index="05">Deleting your data</SectionLabel>
          <p>
            I hold no data from the app, so there is nothing for me to delete. Your settings stay on your Mac and under
            your control.
          </p>
        </section>

        <section>
          <SectionLabel index="06">Changes and questions</SectionLabel>
          <p>
            If this policy changes, I&apos;ll update this page and the date at the top. Questions are welcome at{' '}
            <a href="mailto:info@rickbrown.co.uk" className="text-volt hover:text-bone transition-colors">
              info@rickbrown.co.uk
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  )
}
