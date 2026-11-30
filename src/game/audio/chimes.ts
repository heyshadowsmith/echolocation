import { noise } from '@/core/geometry'
import { grid, pitchOf, scaleOf } from '@/core/music'
import type { Key, Point } from '@/core/types'
import { currentKey, partial } from './instruments'
import { placeAt, placementOf, type Mixer } from './mixer'

export interface Chimes {
  strike: (at: Point, listener: Point) => void
  pulse: (at: Point, listener: Point) => void
}

type Phrase = readonly (readonly [step: number, degree: number])[]

const phrases: readonly Phrase[] = [
  [
    [0, 0],
    [6, 2],
    [12, 1],
  ],
  [
    [2, 4],
    [6, 3],
    [12, 0],
  ],
  [
    [0, 2],
    [6, 4],
    [10, 5],
  ],
  [
    [2, 3],
    [8, 1],
    [14, -1],
  ],
]

const echoSteps = [4, 8, 12]
const echoFade = 0.45
const phraseStep = 4

interface Note {
  at: number
  degree: number
  peak: number
  pan: number
  level: number
}

const ring = (mixer: Mixer, note: Note, key: Key) => {
  const out = placeAt(mixer, { pan: note.pan, level: note.level, wet: 0.95 })
  const frequency = pitchOf(note.degree, key)
  partial(mixer, out, { frequency, at: note.at, length: 1.3, peak: note.peak })
  partial(mixer, out, {
    frequency: frequency * 2.76,
    at: note.at,
    length: 0.35,
    peak: note.peak * 0.25,
  })
}

const withEchoes = (mixer: Mixer, note: Note, key: Key) => {
  ring(mixer, note, key)
  for (const [index, step] of echoSteps.entries()) {
    const side = index % 2 === 0 ? -1 : 1
    ring(
      mixer,
      {
        ...note,
        at: note.at + step * grid,
        peak: note.peak * echoFade ** (index + 1),
        pan: Math.max(-0.9, Math.min(0.9, note.pan + side * 0.6)),
      },
      key,
    )
  }
}

const startOf = (mixer: Mixer): number => {
  const span = grid * phraseStep
  return Math.ceil(mixer.context.currentTime / span + 1e-9) * span
}

const seedOf = (at: Point): number => Math.floor(noise(at.x * 0.37 + at.y * 1.91) * phrases.length)

const placeOf = (at: Point, listener: Point) => placementOf(at, listener, 0.95)

export const createChimes = (mixer: Mixer): Chimes => {
  const counts = new Map<string, number>()
  const play = (at: Point, listener: Point, accent: boolean) => {
    const id = `${String(at.x)},${String(at.y)}`
    const count = counts.get(id) ?? 0
    counts.set(id, count + 1)
    if (!accent && count % 2 === 1) return
    const key = currentKey()
    const base = scaleOf(key).length * 2
    const phrase = phrases[(seedOf(at) + count / 2) % phrases.length] ?? []
    const { pan, level } = placeOf(at, listener)
    const start = startOf(mixer)
    for (const [index, [step, degree]] of phrase.entries()) {
      const peak = (index === 0 ? 0.11 : 0.08) * (accent ? 1.3 : 1)
      withEchoes(mixer, { at: start + step * grid, degree: base + degree, peak, pan, level }, key)
    }
  }
  return {
    strike: (at, listener) => {
      counts.set(`${String(at.x)},${String(at.y)}`, 0)
      play(at, listener, true)
    },
    pulse: (at, listener) => {
      play(at, listener, false)
    },
  }
}
