import type { Metadata } from 'next'
import { Inter, Anton, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { WorldModeProvider } from '@/context/WorldModeContext'
import { PageWipeProvider } from '@/components/site/PageWipe'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: 'Richard Brown',
  description: 'Richard Brown makes games and apps in Unity, C#, TypeScript and Swift. South East, UK.',
  metadataBase: new URL('https://rickbrown.co.uk'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${anton.variable} ${mono.variable} font-sans`}>
      <body>
        <WorldModeProvider>
          <PageWipeProvider>{children}</PageWipeProvider>
        </WorldModeProvider>
      </body>
    </html>
  )
}
