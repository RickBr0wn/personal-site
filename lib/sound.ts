import { useSyncExternalStore } from 'react'

// Retro sound effects, synthesised with the Web Audio API: no audio files to load. Sound is
// off until the visitor turns it on, and the choice is remembered. play() is a no-op while it
// is off, so callers never need to check.

export type Cue =
  | 'select'
  | 'confirm'
  | 'start'
  | 'shoot'
  | 'hit'
  | 'bonus'
  | 'bounce'
  | 'brick'
  | 'eat'
  | 'move'
  | 'turn'
  | 'drop'
  | 'die'
  | 'level'
  | 'over'
  | 'whoosh'
  | 'zap'
  | 'collect'
  | 'beam'
  | 'fanfare'

/** One oscillator note, sliding from `from` to `to` Hz. `at` is its start, in seconds after the cue. */
type Tone = { wave: OscillatorType; from: number; to?: number; at?: number; dur: number; vol?: number }
/** White noise through a filter whose cut-off slides from `from` to `to` Hz. */
type Noise = { noise: BiquadFilterType; from: number; to?: number; at?: number; dur: number; vol?: number }
type Part = Tone | Noise

/** Notes in sequence, each `step` seconds apart; the last one rings for `tail`. */
const arp = (wave: OscillatorType, notes: number[], step: number, tail = step, vol = 0.45): Tone[] =>
  notes.map((from, i) => ({ wave, from, at: i * step, dur: i === notes.length - 1 ? tail : step, vol }))

const CUES: Record<Cue, Part[]> = {
  select: [{ wave: 'square', from: 880, dur: 0.035, vol: 0.25 }],
  confirm: arp('square', [660, 990], 0.06, 0.1),
  start: arp('square', [523, 659, 784], 0.07, 0.14),
  shoot: [{ wave: 'square', from: 1200, to: 300, dur: 0.09, vol: 0.25 }],
  hit: [
    { noise: 'lowpass', from: 3000, to: 300, dur: 0.18, vol: 0.7 },
    { wave: 'square', from: 220, to: 60, dur: 0.12, vol: 0.3 },
  ],
  bonus: arp('square', [784, 988, 1319, 1568], 0.05, 0.12, 0.35),
  bounce: [{ wave: 'square', from: 330, dur: 0.03, vol: 0.3 }],
  brick: [{ wave: 'triangle', from: 1046, to: 900, dur: 0.06, vol: 0.5 }],
  eat: [{ wave: 'square', from: 440, to: 880, dur: 0.07, vol: 0.3 }],
  move: [{ wave: 'square', from: 220, dur: 0.02, vol: 0.18 }],
  turn: [{ wave: 'square', from: 520, to: 700, dur: 0.04, vol: 0.22 }],
  drop: [
    { noise: 'lowpass', from: 900, to: 100, dur: 0.12, vol: 0.6 },
    { wave: 'triangle', from: 120, to: 50, dur: 0.12, vol: 0.6 },
  ],
  die: [
    { wave: 'square', from: 440, to: 55, dur: 0.6, vol: 0.35 },
    { noise: 'lowpass', from: 2000, to: 200, dur: 0.35, vol: 0.5 },
  ],
  level: arp('triangle', [523, 659, 784, 1046], 0.07, 0.22, 0.6),
  over: arp('square', [392, 311, 233], 0.16, 0.4, 0.35),
  whoosh: [{ noise: 'bandpass', from: 300, to: 3000, dur: 0.35, vol: 0.45 }],
  zap: [{ wave: 'square', from: 1600, to: 400, dur: 0.06, vol: 0.15 }],
  collect: arp('triangle', [1318, 1760], 0.06, 0.16, 0.6),
  beam: [
    { wave: 'triangle', from: 392, to: 784, dur: 0.4, vol: 0.5 },
    { wave: 'triangle', from: 1175, at: 0.2, dur: 0.35, vol: 0.4 },
  ],
  fanfare: [...arp('square', [523, 659, 784, 1046], 0.1, 0.1, 0.3), ...arp('square', [784, 1046], 0.15, 0.6, 0.3).map(t => ({ ...t, at: (t.at ?? 0) + 0.45 }))],
}

const KEY = 'rick-sound'
const MASTER = 0.16
/** The same cue twice inside this many seconds plays once: a ball can clip two bricks in one frame. */
const REPEAT_GAP = 0.03

let enabled = false
let loaded = false
const listeners = new Set<() => void>()

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
const lastPlayed = new Map<Cue, number>()

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    enabled = localStorage.getItem(KEY) === 'on'
  } catch {
    enabled = false
  }
}

function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = MASTER
    master.connect(ctx.destination)
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** A quick attack, then an exponential fall to silence at `end`. */
function envelope(ac: AudioContext, start: number, end: number, vol: number) {
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(vol, start + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  gain.connect(master!)
  return gain
}

function playPart(ac: AudioContext, part: Part, now: number) {
  const start = now + (part.at ?? 0)
  const end = start + part.dur
  const out = envelope(ac, start, end, part.vol ?? 0.5)
  if ('noise' in part) {
    const src = ac.createBufferSource()
    src.buffer = noiseBuffer
    const filter = ac.createBiquadFilter()
    filter.type = part.noise
    filter.frequency.setValueAtTime(part.from, start)
    if (part.to) filter.frequency.exponentialRampToValueAtTime(part.to, end)
    src.connect(filter).connect(out)
    src.start(start)
    src.stop(end + 0.02)
  } else {
    const osc = ac.createOscillator()
    osc.type = part.wave
    osc.frequency.setValueAtTime(part.from, start)
    if (part.to) osc.frequency.exponentialRampToValueAtTime(part.to, end)
    osc.connect(out)
    osc.start(start)
    osc.stop(end + 0.02)
  }
}

/** Plays a sound effect, if sound is on. */
export function play(cue: Cue) {
  load()
  if (!enabled) return
  // Browsers refuse to start audio before the visitor has clicked or pressed a key. Skipping
  // until then avoids a console warning when sound was left on from an earlier visit.
  if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  const ac = audio()
  const now = ac.currentTime
  if (now - (lastPlayed.get(cue) ?? -1) < REPEAT_GAP) return
  lastPlayed.set(cue, now)
  for (const part of CUES[cue]) playPart(ac, part, now)
}

export const sound = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  isOn() {
    load()
    return enabled
  },
  set(on: boolean) {
    load()
    enabled = on
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off')
    } catch {
      // Private mode or full storage: the choice just won't be remembered.
    }
    // Called from a click, so this is the moment the browser lets audio start.
    if (on) play('confirm')
    listeners.forEach(listener => listener())
  },
  toggle() {
    sound.set(!sound.isOn())
  },
}

/** Whether sound is on. False on the server and during hydration. */
export function useSoundOn() {
  return useSyncExternalStore(sound.subscribe, sound.isOn, () => false)
}
