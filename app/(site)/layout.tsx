import Nav from '@/components/Nav'

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-6 py-16">{children}</main>
      <footer className="max-w-4xl mx-auto px-6 py-8 border-t border-zinc-800 mt-8">
        <p className="text-sm text-zinc-600">© {new Date().getFullYear()} Rick Brown</p>
      </footer>
    </>
  )
}
