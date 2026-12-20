import Nav from '@/components/Nav'

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-grid min-h-screen">
      <Nav />
      <main className="max-w-5xl mx-auto px-6 pt-16 pb-24">{children}</main>
      <footer className="max-w-5xl mx-auto px-6 py-8 border-t border-bone/10 flex flex-wrap gap-4 justify-between font-mono text-[11px] tracking-[0.25em] uppercase text-bone/40">
        <span>© {new Date().getFullYear()} Richard Brown</span>
        <a href="mailto:info@rickbrown.co.uk" className="hover:text-volt transition-colors">
          info@rickbrown.co.uk
        </a>
      </footer>
    </div>
  )
}
