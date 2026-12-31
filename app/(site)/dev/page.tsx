import type { Metadata } from 'next'
import Image from 'next/image'
import { WORLD_NODES, levelNumber, projectLinks, type ProjectNodeData } from '@/components/world/worldConfig'
import PlayWorldButton from '@/components/site/PlayWorldButton'
import SectionLabel from '@/components/site/SectionLabel'

export const metadata: Metadata = {
  title: 'Projects | Richard Brown',
  description: 'Games, web apps, Apple apps and tools by Richard Brown. Every project is also a level in the 3D world.',
}

const LOADOUT = [
  'Unity', 'C#', 'TypeScript', 'three.js', 'React', 'Next.js',
  'Node.js', 'PostgreSQL', 'MongoDB', 'Swift', 'SwiftUI', 'AppKit',
]

// Games lead: they're the work Richard most wants seen, so visitors meet them first.
const GROUPS: { label: string; kinds: string[] }[] = [
  { label: 'Games', kinds: ['Game'] },
  { label: 'Web', kinds: ['Web'] },
  { label: 'Apple', kinds: ['iOS', 'macOS'] },
  { label: 'Tools', kinds: ['Tool'] },
]

const SIDE_QUESTS = [
  {
    project: 'p5.js Web Editor',
    projectUrl: 'https://github.com/processing/p5.js-web-editor',
    items: [
      { title: 'Add ability to toggle line numbers in accessibility settings', url: 'https://github.com/processing/p5.js-web-editor/pull/1146', status: 'Merged' },
      { title: 'Add toast notification when creating a new file', url: 'https://github.com/processing/p5.js-web-editor/pull/1147', status: 'Merged' },
    ],
  },
  {
    project: 'Nmap',
    projectUrl: 'https://github.com/nmap/nmap',
    items: [
      { title: 'Fix implicit HTML decoding bug in nselib/url; add html_encode and html_decode', url: 'https://github.com/nmap/nmap/issues/3324', status: 'Pending review' },
    ],
  },
]

const projects = WORLD_NODES.filter(n => n.description)

function ProjectTile({ node }: { node: ProjectNodeData }) {
  const { primaryUrl, primaryLabel, sourceUrl, sourceLabel } = projectLinks(node)

  return (
    <article className="group relative flex flex-col border border-bone/10 bg-ink/70 p-6 transition-all duration-200 hover:border-volt hover:-translate-y-1">
      <span aria-hidden className="absolute left-0 top-0 h-full w-[3px] bg-volt scale-y-0 origin-top transition-transform duration-200 group-hover:scale-y-100" />
      {node.image && (
        <Image
          src={node.image.src}
          alt={node.image.alt}
          width={880}
          height={550}
          sizes="(min-width: 768px) 440px, 100vw"
          className="mb-5 w-full border border-bone/10"
        />
      )}
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.3em] uppercase">
        <span className="text-volt">Lvl {levelNumber(node.id)}</span>
        <span className="text-bone/40">
          {node.kind} · {node.year}
        </span>
      </div>

      <h3 className="mt-3 font-display uppercase text-4xl leading-none tracking-wide transition-colors group-hover:text-volt">
        {node.label}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-bone/65">{node.description}</p>

      <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Stack">
        {node.stack.map(item => (
          <li key={item} className="font-mono text-[10px] tracking-[0.2em] uppercase border border-bone/15 px-2 py-0.5 text-bone/70">
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6 flex items-center gap-5 font-mono text-[11px] tracking-[0.25em] uppercase">
        {primaryUrl ? (
          <a href={primaryUrl} target="_blank" rel="noopener noreferrer" className="text-volt hover:text-bone transition-colors">
            ▶ {primaryLabel}
          </a>
        ) : (
          <span className="text-bone/35">{node.status ?? 'Private repo'}</span>
        )}
        {sourceUrl && (
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="text-bone/55 hover:text-bone transition-colors">
            {sourceLabel} ↗
          </a>
        )}
      </div>
    </article>
  )
}

export default function ProjectsPage() {
  let section = 0
  const nextIndex = () => String(++section).padStart(2, '0')

  return (
    <>
      <header className="mb-20">
        <p className="kin-in font-mono text-xs tracking-[0.3em] uppercase text-volt">Level select</p>
        <h1 className="kin-slam mt-3 font-display uppercase leading-[0.85] text-[clamp(4rem,13vw,9rem)]" style={{ animationDelay: '80ms' }}>
          Projects
        </h1>
        <p className="kin-in mt-6 max-w-xl font-mono text-sm leading-relaxed text-bone/70" style={{ animationDelay: '200ms' }}>
          Games first, then the web apps, Apple apps and tools I build along the way. Every project here is also a level
          in the 3D world, if you would rather walk to it.
        </p>
        <div className="kin-in mt-8" style={{ animationDelay: '280ms' }}>
          <PlayWorldButton />
        </div>
      </header>

      <div className="space-y-20">
        {GROUPS.map(group => {
          const items = projects.filter(p => group.kinds.includes(p.kind))
          if (items.length === 0) return null
          return (
            <section key={group.label}>
              <SectionLabel index={nextIndex()}>{group.label}</SectionLabel>
              <div className="grid gap-4 md:grid-cols-2">
                {items.map(node => (
                  <ProjectTile key={node.id} node={node} />
                ))}
              </div>
            </section>
          )
        })}

        <section>
          <SectionLabel index={nextIndex()}>Side quests: open source</SectionLabel>
          <div className="space-y-8">
            {SIDE_QUESTS.map(quest => (
              <div key={quest.project}>
                <a
                  href={quest.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-display uppercase text-2xl tracking-wide hover:text-volt transition-colors"
                >
                  {quest.project}
                </a>
                <ul className="mt-3 space-y-2">
                  {quest.items.map(item => (
                    <li key={item.url} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span
                        className={`font-mono text-[10px] tracking-[0.2em] uppercase px-1.5 py-0.5 ${
                          item.status === 'Merged' ? 'bg-volt text-ink' : 'border border-bone/25 text-bone/60'
                        }`}
                      >
                        {item.status}
                      </span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-bone/80 hover:text-volt transition-colors"
                      >
                        {item.title} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section>
          <SectionLabel index={nextIndex()}>Loadout</SectionLabel>
          <ul className="flex flex-wrap gap-2">
            {LOADOUT.map(skill => (
              <li key={skill} className="font-mono text-xs tracking-[0.15em] uppercase border border-bone/15 px-3 py-1.5 text-bone/80">
                {skill}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-20">
        <a
          href="https://github.com/RickBr0wn"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs tracking-[0.25em] uppercase text-bone/50 hover:text-volt transition-colors"
        >
          More on GitHub ↗
        </a>
      </div>
    </>
  )
}
