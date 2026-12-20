'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useWorldMode } from '@/context/WorldModeContext'
import ControlsHint from '@/components/world/ControlsHint'
import LevelCard from '@/components/world/LevelCard'
import WorldHud from '@/components/world/WorldHud'
import RunComplete from '@/components/world/RunComplete'
import KineticField from '@/components/title/KineticField'
import Arcade, { ARCADE_PANEL_QUERY } from '@/components/title/Arcade'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { htmlPortal } from '@/lib/world/htmlPortal'
import { usePageWipe } from '@/components/site/PageWipe'
import SoundToggle from '@/components/site/SoundToggle'
import { play } from '@/lib/sound'

const WorldCanvas = dynamic(() => import('@/components/world/WorldCanvas'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 bg-ink flex items-center justify-center">
      <p className="font-mono text-xs tracking-[0.3em] text-volt animate-pulse">LOADING WORLD</p>
    </div>
  ),
})

const STACK = ['Unity', 'C#', 'TypeScript', 'three.js', 'Swift']
const HI_SCORE_KEY = 'rick-title-hiscore'

// A quick kick in the style of the title's .kin-slam (globals.css): the label stays visible,
// leans forward past its spot, rebounds and settles on the selected translate-x-2 (0.5rem).
const MENU_KICK: Keyframe[] = [
  { transform: 'translateX(0) skewX(0)' },
  { transform: 'translateX(1.1rem) skewX(-8deg)', offset: 0.4 },
  { transform: 'translateX(0.3rem) skewX(3deg)', offset: 0.75 },
  { transform: 'translateX(0.5rem) skewX(0)' },
]
const pad = (n: number) => String(n).padStart(6, '0')

type MenuItem = { label: string; hint: string; action: () => void }

export default function Home() {
  const { is3D, motionReduced } = useWorldMode()
  const navigate = usePageWipe()
  // Wide screens play the arcade in a panel beside the title; smaller ones get a menu item.
  const arcadePanel = useMediaQuery(ARCADE_PANEL_QUERY)
  const shakeRef = useRef<HTMLDivElement>(null)
  const fpsRef = useRef<HTMLSpanElement>(null)
  // Score lives in refs and is written straight to the DOM, so a hit doesn't re-render the page.
  const scoreRef = useRef<HTMLSpanElement>(null)
  const hiRef = useRef<HTMLSpanElement>(null)
  const score = useRef(0)
  const hiScore = useRef(0)
  const [selected, setSelected] = useState(0)
  const [stackIndex, setStackIndex] = useState(0)

  // Mousing onto a menu item kicks its label. Only the label moves, so the
  // button under the cursor stays put and the hover can't flicker. A replay already running is
  // left to finish.
  const slamLabel = useCallback(
    (button: HTMLElement) => {
      if (motionReduced) return
      const label = button.querySelector<HTMLElement>('[data-slam]')
      if (!label || label.getAnimations().some(a => a.playState === 'running')) return
      label.animate(MENU_KICK, { duration: 260, easing: 'ease-out' })
    },
    [motionReduced],
  )

  // Memoised so the menu's key listener below isn't torn down and re-added on every render.
  const items: MenuItem[] = useMemo(
    () => [
      ...(motionReduced ? [] : [{ label: 'Play 3D', hint: 'Walk the world', action: () => navigate('/', { world: true }) }]),
      ...(arcadePanel ? [] : [{ label: 'Play 2D', hint: 'Arcade', action: () => navigate('/arcade') }]),
      { label: 'Projects', hint: 'Level select', action: () => navigate('/dev') },
      { label: 'About', hint: 'Player profile', action: () => navigate('/about') },
      {
        label: 'GitHub',
        hint: 'Source code',
        action: () => window.open('https://github.com/RickBr0wn', '_blank', 'noopener,noreferrer'),
      },
    ],
    [motionReduced, arcadePanel, navigate],
  )
  // The menu can shrink when the window widens past the panel breakpoint.
  const current = Math.min(selected, items.length - 1)

  const shake = useCallback((strength: number) => {
    const s = strength
    shakeRef.current?.animate(
      [
        { transform: 'translate(0, 0)' },
        { transform: `translate(${-6 * s}px, ${3 * s}px)` },
        { transform: `translate(${5 * s}px, ${-4 * s}px)` },
        { transform: `translate(${-3 * s}px, ${-2 * s}px)` },
        { transform: `translate(${2 * s}px, ${2 * s}px)` },
        { transform: 'translate(0, 0)' },
      ],
      { duration: 220 + 80 * s, easing: 'ease-out' },
    )
  }, [])

  const addScore = useCallback((points: number) => {
    score.current += points
    if (scoreRef.current) scoreRef.current.textContent = pad(score.current)
    if (score.current > hiScore.current) {
      hiScore.current = score.current
      localStorage.setItem(HI_SCORE_KEY, String(hiScore.current))
      if (hiRef.current) hiRef.current.textContent = pad(hiScore.current)
    }
  }, [])

  useEffect(() => {
    if (is3D) return
    hiScore.current = Number(localStorage.getItem(HI_SCORE_KEY)) || 0
    if (hiRef.current) hiRef.current.textContent = pad(hiScore.current)
    if (scoreRef.current) scoreRef.current.textContent = pad(score.current)
  }, [is3D])

  useEffect(() => {
    if (is3D || motionReduced) return
    const id = setInterval(() => setStackIndex(i => (i + 1) % STACK.length), 1600)
    return () => clearInterval(id)
  }, [is3D, motionReduced])

  // Arrow keys or W/S move the selector, Enter confirms, like a game menu.
  useEffect(() => {
    if (is3D) return
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (key === 'arrowdown' || key === 's') {
        e.preventDefault()
        play('select')
        setSelected((current + 1) % items.length)
      } else if (key === 'arrowup' || key === 'w') {
        e.preventDefault()
        play('select')
        setSelected((current - 1 + items.length) % items.length)
      } else if (key === 'enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        play('confirm')
        items[current]?.action()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [is3D, items, current])

  // Stays mounted across title and world, so 3D labels can always clean up (see htmlPortal).
  const labelLayer = (
    <div
      ref={el => {
        if (el) htmlPortal.current = el
      }}
      className="fixed inset-0 pointer-events-none z-[1]"
    />
  )

  if (is3D) {
    return (
      <>
        {labelLayer}
        {/*
          Only the canvas lives in this wrapper. A fixed element is its own stacking
          context, so HUD pieces inside it could never rise above the label layer.
        */}
        <div className="fixed inset-0" style={{ touchAction: 'none' }}>
          <WorldCanvas />
        </div>
        <ControlsHint />
        <WorldHud />
        <LevelCard />
        <RunComplete />
        <div className="fixed top-5 right-5 z-50 flex items-stretch gap-2">
          <SoundToggle compact className="px-4 py-2 bg-ink/85 border border-bone/20 backdrop-blur-sm hover:border-volt" />
          <button
            onClick={() => navigate('/', { world: false })}
            className="px-4 py-2 bg-ink/85 border border-bone/20 text-bone font-mono text-xs tracking-[0.2em] uppercase backdrop-blur-sm hover:border-volt hover:text-volt transition-colors"
          >
            Exit to title
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      {labelLayer}
      <div className="fixed inset-0 overflow-hidden bg-ink text-bone select-none">
        <KineticField onBurst={motionReduced ? undefined : shake} onScore={addScore} fpsRef={fpsRef} />
        <div className="pointer-events-none fixed inset-0 title-vignette" />

        <div ref={shakeRef} className="relative h-full flex flex-col px-6 md:px-12 py-6">
          <header className="flex items-start justify-between font-mono text-[11px] tracking-[0.25em] uppercase text-bone/60">
            <span className="kin-in" style={{ animationDelay: '0ms' }}>
              <span className="text-volt">RB</span> / Rick Brown
            </span>
            <span className="kin-in text-right" style={{ animationDelay: '80ms' }}>
              {motionReduced ? (
                'South East, UK'
              ) : (
                <>
                  Score <span ref={scoreRef} className="text-volt tabular-nums">000000</span>
                  <br />
                  Hi <span ref={hiRef} className="text-bone tabular-nums">000000</span>
                  <span className="mx-2 text-bone/30">·</span>
                  FPS <span ref={fpsRef} className="text-bone tabular-nums">60</span>
                </>
              )}
            </span>
          </header>

          <main className="flex-1 flex flex-col justify-center md:pl-[7vw]">
            <p
              className="kin-in font-mono text-xs md:text-sm tracking-[0.3em] uppercase text-volt mb-4"
              style={{ animationDelay: '120ms' }}
            >
              Player one
            </p>

            <h1 className="font-display uppercase leading-[0.86] tracking-tight text-[clamp(3rem,min(26vw,23vh),16rem)]">
              <span className="kin-slam block" style={{ animationDelay: '180ms' }}>
                Rick
              </span>
              <span className="kin-slam block title-outline" style={{ animationDelay: '300ms' }}>
                Brown
              </span>
            </h1>

            <p
              className="kin-in mt-[2.5vh] font-mono text-sm md:text-base text-bone/70 flex items-center gap-3"
              style={{ animationDelay: '460ms' }}
            >
              <span>Makes games and apps in</span>
              <span className="inline-block overflow-hidden h-[1.5em] align-bottom">
                <span key={stackIndex} className="block text-volt stack-tick">
                  {STACK[stackIndex]}
                </span>
              </span>
            </p>

            <nav aria-label="Main menu" className="mt-[5vh] flex flex-col items-start">
              {items.map((item, i) => {
                const active = i === current
                return (
                  <button
                    key={item.label}
                    onMouseEnter={e => {
                      if (i !== current) play('select')
                      setSelected(i)
                      slamLabel(e.currentTarget)
                    }}
                    onFocus={() => setSelected(i)}
                    onClick={() => {
                      play('confirm')
                      item.action()
                    }}
                    className="kin-in group flex items-baseline gap-4 py-1 outline-none"
                    style={{ animationDelay: `${560 + i * 70}ms` }}
                  >
                    <span
                      aria-hidden
                      className={`font-mono text-volt text-sm transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`}
                    >
                      ▶
                    </span>
                    <span
                      data-slam
                      className={`font-display uppercase text-[clamp(1.75rem,4.6vh,2.5rem)] leading-[1.15] tracking-wide transition-all duration-150 ${
                        active ? 'text-volt translate-x-2' : 'text-bone/50'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span
                      className={`hidden sm:inline font-mono text-[11px] tracking-[0.25em] uppercase transition-opacity ${
                        active ? 'opacity-60' : 'opacity-0'
                      }`}
                    >
                      {item.hint}
                    </span>
                  </button>
                )
              })}
            </nav>
          </main>

          {arcadePanel && (
            // A wrapper centres the panel in the space right of the title. It can't be done on the
            // panel itself: kin-in animates transform.
            <div className="pointer-events-none absolute inset-y-0 left-[55%] right-12 flex items-center justify-center">
              <aside
                aria-label="Arcade"
                className="kin-in pointer-events-auto w-[clamp(336px,min(calc(30vw+36px),calc((78vh-90px)*0.8+36px)),496px)]"
                style={{ animationDelay: '700ms' }}
              >
                <Arcade />
              </aside>
            </div>
          )}

          <footer className="flex items-end justify-between font-mono text-[11px] tracking-[0.25em] uppercase text-bone/40">
            <span className="hidden md:inline">▲▼ select · Enter confirm{!motionReduced && ' · shoot the ships'}</span>
            <span className="flex items-baseline gap-4">
              <SoundToggle />
              <span>{!motionReduced && 'South East, UK · '}© {new Date().getFullYear()}</span>
            </span>
          </footer>
        </div>
      </div>
    </>
  )
}
