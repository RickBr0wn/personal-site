import { ImageResponse } from 'next/og'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'

// Shared link-preview image (Open Graph and X), rendered at build time by
// next/og. It mirrors the title screen: name, tagline, streaks, a pixel ship.
// next/og's renderer (Satori) only supports flexbox layout, so every element
// with more than one child needs display: flex.

export const shareImageSize = { width: 1200, height: 630 }
export const shareImageAlt = 'Richard Brown: makes games and apps in Unity, C#, TypeScript and Swift.'

const INK = '#0b0b0d'
const BONE = '#f2f1ec'
const VOLT = '#d4ff3a'

// Same saucer as the title screen's alien ships ('#' hull, 'o' lights).
const SAUCER = ['...ooooo...', '..ooooooo..', '.#########.', '###o#o#o###', '.#########.', '..#.....#..']
const PIXEL = 14

// Fixed streak layout so every build produces the same image.
const STREAKS = [
  { x: 640, y: 70, w: 180, o: 0.35 },
  { x: 900, y: 150, w: 120, o: 0.2 },
  { x: 760, y: 250, w: 220, o: 0.5, volt: true },
  { x: 1010, y: 330, w: 150, o: 0.25 },
  { x: 690, y: 430, w: 130, o: 0.3 },
  { x: 930, y: 500, w: 240, o: 0.45 },
  { x: 420, y: 606, w: 110, o: 0.2, volt: true },
  { x: 1080, y: 90, w: 90, o: 0.3 },
]

async function loadFont(file: string) {
  return readFile(join(process.cwd(), 'assets/fonts', file))
}

export async function renderShareImage() {
  const [anton, mono] = await Promise.all([loadFont('Anton-Regular.ttf'), loadFont('JetBrainsMono-Bold.ttf')])

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          background: INK,
          backgroundImage:
            'linear-gradient(rgba(212,255,58,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(212,255,58,0.06) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: 'JetBrains Mono',
          color: BONE,
        }}
      >
        {STREAKS.map((s, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: s.x,
              top: s.y,
              width: s.w,
              height: 3,
              background: s.volt ? VOLT : BONE,
              opacity: s.o,
              transform: 'rotate(-11.5deg)',
            }}
          />
        ))}

        <div style={{ position: 'absolute', left: 860, top: 200, display: 'flex', flexDirection: 'column' }}>
          {SAUCER.map((row, r) => (
            <div key={r} style={{ display: 'flex' }}>
              {row.split('').map((cell, c) => (
                <div
                  key={c}
                  style={{
                    width: PIXEL,
                    height: PIXEL,
                    background: cell === '.' ? 'transparent' : cell === 'o' ? BONE : VOLT,
                  }}
                />
              ))}
            </div>
          ))}
        </div>

        <div
          style={{
            position: 'absolute',
            left: 72,
            top: 56,
            right: 72,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 22,
            letterSpacing: 6,
          }}
        >
          <div style={{ display: 'flex', color: VOLT }}>PLAYER ONE</div>
          <div style={{ display: 'flex', color: 'rgba(242,241,236,0.6)' }}>RICKBROWN.CO.UK</div>
        </div>

        <div style={{ position: 'absolute', left: 64, top: 104, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontFamily: 'Anton', fontSize: 210, lineHeight: 0.92, color: BONE }}>RICHARD</div>
          <div
            style={{
              display: 'flex',
              fontFamily: 'Anton',
              fontSize: 210,
              lineHeight: 0.92,
              // Satori can't draw outlined text (the site's BROWN style), so it's solid lime here.
              color: VOLT,
            }}
          >
            BROWN
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 72,
            bottom: 56,
            right: 72,
            display: 'flex',
            fontSize: 24,
            letterSpacing: 3,
            color: 'rgba(242,241,236,0.75)',
          }}
        >
          MAKES GAMES AND APPS IN UNITY · C# · TYPESCRIPT · SWIFT
        </div>
      </div>
    ),
    {
      ...shareImageSize,
      fonts: [
        { name: 'Anton', data: anton, weight: 400, style: 'normal' },
        { name: 'JetBrains Mono', data: mono, weight: 700, style: 'normal' },
      ],
    },
  )
}
