import type { Metadata } from 'next'
import { Inter, Anton, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { WorldModeProvider } from '@/context/WorldModeContext'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: 'Rick Brown | Game programmer',
  description: 'Rick Brown builds games and interactive software in Unity, C#, TypeScript and Swift.',
  metadataBase: new URL('https://rickbrown.co.uk'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${anton.variable} ${mono.variable} font-sans`}>
      <body>
        <WorldModeProvider>{children}</WorldModeProvider>
      </body>
    </html>
  )
}
