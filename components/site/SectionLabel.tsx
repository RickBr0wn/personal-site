interface SectionLabelProps {
  index: string
  children: React.ReactNode
}

/** Numbered mono section heading, e.g. "01 / Games", with a rule running off to the right. */
export default function SectionLabel({ index, children }: SectionLabelProps) {
  return (
    <h2 className="flex items-center gap-4 font-mono text-[11px] tracking-[0.3em] uppercase text-bone/50 mb-6">
      <span className="text-volt">{index}</span>
      <span>/</span>
      <span>{children}</span>
      <span aria-hidden className="flex-1 h-px bg-bone/10" />
    </h2>
  )
}
