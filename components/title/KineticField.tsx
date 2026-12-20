'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { createAlienSystem } from '@/lib/title/aliens'
import { play } from '@/lib/sound'

// Streaks drift along one heading. z is depth (0.15 far .. 1 near): nearer
// streaks move faster, draw longer and brighter, which gives cheap parallax.
type Streak = { x: number; y: number; z: number; len: number; accent: boolean }
type Spark = { x: number; y: number; vx: number; vy: number; life: number }

const HEADING = -0.2 // radians, slightly uphill left to right
const DIR_X = Math.cos(HEADING)
const DIR_Y = Math.sin(HEADING)
const VOLT = '212, 255, 58'
const BONE = '242, 241, 236'
const REPEL_RADIUS = 150

interface KineticFieldProps {
  /** Called on each click, so the page can shake the title. Strength is 1 for a miss, 2 for a hit. */
  onBurst?: (strength: number) => void
  /** Called with the points for each alien shot down. */
  onScore?: (points: number) => void
  /** Span that receives a live frames-per-second readout. */
  fpsRef?: React.RefObject<HTMLSpanElement | null>
}

export default function KineticField({ onBurst, onScore, fpsRef }: KineticFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onBurstRef = useRef(onBurst)
  const onScoreRef = useRef(onScore)
  // Keep the latest callbacks for the canvas loop without restarting it.
  useLayoutEffect(() => {
    onBurstRef.current = onBurst
    onScoreRef.current = onScore
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let streaks: Streak[] = []
    const sparks: Spark[] = []
    const pointer = { x: -9999, y: -9999 }
    let boost = 0 // extra speed from pointer movement and clicks, decays to 0
    let raf = 0
    let last = performance.now()
    let fpsFrames = 0
    let fpsTime = 0
    // Canvas text can't read CSS variables, so resolve the mono font family once.
    const monoFont =
      getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() || 'monospace'
    const aliens = createAlienSystem(monoFont)

    const spawn = (anywhere: boolean): Streak => {
      const z = 0.15 + Math.random() ** 2 * 0.85
      return {
        // New streaks enter from the left edge; the first batch fills the screen.
        x: anywhere ? Math.random() * w : -Math.random() * 200,
        y: Math.random() * (h + 200) - 100,
        z,
        len: 30 + Math.random() * 90,
        accent: Math.random() < 0.08,
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.max(70, Math.min(240, Math.round((w * h) / 8000)))
      streaks = Array.from({ length: count }, () => spawn(true))
      if (reduced) draw(0)
    }

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h)
      const speed = 1 + boost

      for (const s of streaks) {
        s.x += DIR_X * s.z * 520 * speed * dt
        s.y += DIR_Y * s.z * 520 * speed * dt

        // Push streaks away from the pointer so the cursor carves a wake.
        const dx = s.x - pointer.x
        const dy = s.y - pointer.y
        const d2 = dx * dx + dy * dy
        if (d2 < REPEL_RADIUS * REPEL_RADIUS && d2 > 1) {
          const d = Math.sqrt(d2)
          const force = (1 - d / REPEL_RADIUS) * 900 * dt * s.z
          s.x += (dx / d) * force
          s.y += (dy / d) * force
        }

        if (s.x > w + 150 || s.y < -150 || s.y > h + 150) Object.assign(s, spawn(false))

        const len = s.len * s.z * (1 + boost * 0.8)
        const alpha = 0.12 + s.z * 0.6
        ctx.strokeStyle = `rgba(${s.accent ? VOLT : BONE}, ${alpha})`
        ctx.lineWidth = s.z * 2.2
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - DIR_X * len, s.y - DIR_Y * len)
        ctx.stroke()
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]
        p.life -= dt * 1.6
        if (p.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        p.vx *= 1 - 3 * dt
        p.vy *= 1 - 3 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        ctx.strokeStyle = `rgba(${VOLT}, ${p.life})`
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04)
        ctx.stroke()
      }

      aliens.update(dt, w, h)
      aliens.draw(ctx)

      boost *= Math.pow(0.08, dt) // roughly 92% of the boost gone after a second
    }

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      draw(dt)

      fpsFrames++
      fpsTime += dt
      if (fpsTime >= 0.5 && fpsRef?.current) {
        fpsRef.current.textContent = String(Math.round(fpsFrames / fpsTime))
        fpsFrames = 0
        fpsTime = 0
      }
      raf = requestAnimationFrame(loop)
    }

    const handleMove = (e: PointerEvent) => {
      if (pointer.x > -9000) {
        const moved = Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y)
        boost = Math.min(boost + moved * 0.004, 4)
      }
      pointer.x = e.clientX
      pointer.y = e.clientY
    }

    const handleLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    const handleDown = (e: PointerEvent) => {
      // Clicks in the arcade panel belong to that game; the ships fly behind it.
      if (e.target instanceof Element && e.target.closest('[data-arcade]')) return
      const points = aliens.hit(e.clientX, e.clientY)
      if (points > 0) onScoreRef.current?.(points)
      play(points > 0 ? 'hit' : 'zap')
      for (let i = 0; i < (points ? 60 : 36); i++) {
        const a = Math.random() * Math.PI * 2
        const v = 300 + Math.random() * 700
        sparks.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 })
      }
      boost = Math.min(boost + 3, 6)
      onBurstRef.current?.(points ? 2 : 1)
    }

    resize()
    window.addEventListener('resize', resize)

    if (!reduced) {
      window.addEventListener('pointermove', handleMove)
      window.addEventListener('pointerdown', handleDown)
      document.addEventListener('pointerleave', handleLeave)
      raf = requestAnimationFrame(loop)
    }

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerdown', handleDown)
      document.removeEventListener('pointerleave', handleLeave)
    }
  }, [fpsRef])

  return <canvas ref={canvasRef} aria-hidden className="fixed inset-0 pointer-events-none" />
}
