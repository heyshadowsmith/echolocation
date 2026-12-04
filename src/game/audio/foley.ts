import { noise } from '@/core/geometry'
import { grid, pitchOf } from '@/core/music'
import type { GameEvent, Point } from '@/core/types'
import { placeAt, placementOf, type Mixer } from './mixer'
import { playFanfare } from './fanfare'
import { crackle, isWorldEvent, playWorld } from './rocks'
import { beat, bowed, currentKey, felt, glass, marimba, playNote } from './instruments'
import { burst, shout, tone } from './voices'

type SoundEvent = Extract<GameEvent, { kind: 'sound' }>

const footstep = (mixer: Mixer, out: AudioNode, vary: number) => {
  burst(mixer, out, {
    filter: 'bandpass',
    frequency: 2200 + vary * 900,
    length: 0.045,
    peak: 0.5,
    offset: vary,
  })
  tone(mixer, out, { type: 'triangle', from: 360 + vary * 120, to: 150, length: 0.08, peak: 0.35 })
}

const landing = (mixer: Mixer, out: AudioNode, event: SoundEvent, vary: number) => {
  const force = event.radius / 330
  burst(mixer, out, {
    filter: 'lowpass',
    frequency: 900,
    length: 0.18,
    peak: 0.2 + force * 0.25,
    offset: vary,
  })
  const at = beat(mixer)
  felt(mixer, out, { at, degree: -5, peak: 0.3 + force * 0.2 })
  felt(mixer, out, { at, degree: -2, peak: 0.18 })
}

const tap = (mixer: Mixer, out: AudioNode) => {
  burst(mixer, out, { filter: 'highpass', frequency: 4000, length: 0.02, peak: 0.25 })
  marimba(mixer, out, { at: beat(mixer), degree: 10, peak: 0.3 })
}

const yell = (mixer: Mixer, out: AudioNode, event: SoundEvent) => {
  const force = event.radius / 650
  shout(mixer, out, {
    from: 190 + force * 60,
    to: 280 + force * 90,
    length: 0.22 + force * 0.18,
    peak: 0.5 + force * 0.4,
    formants: [760, 1180, 2500],
  })
  burst(mixer, out, { filter: 'bandpass', frequency: 1400, length: 0.12, peak: 0.12 })
  const at = beat(mixer)
  const peak = 0.2 + event.radius / 2600
  for (const degree of [5, 8, 10]) marimba(mixer, out, { at, degree, peak })
}

const pebble = (mixer: Mixer, out: AudioNode, event: SoundEvent, vary: number) => {
  burst(mixer, out, { filter: 'bandpass', frequency: 4000, length: 0.025, peak: 0.2, offset: vary })
  const degree = 9 + Math.round(((event.radius - 90) / 240) * 4)
  marimba(mixer, out, { at: beat(mixer), degree, peak: 0.3 })
}

const clatter = (mixer: Mixer, out: AudioNode, vary: number) => {
  const start = beat(mixer) - mixer.context.currentTime
  for (const [index, step] of [0, 1, 2].entries()) {
    burst(mixer, out, {
      filter: 'bandpass',
      frequency: 2600 + vary * 600 + index * 300,
      length: 0.03,
      peak: index === 0 ? 0.3 : 0.16,
      delay: start + step * grid,
      offset: vary,
    })
  }
}

const flutter = (mixer: Mixer, out: AudioNode, vary: number) => {
  for (const [index, frequency] of [520, 380].entries()) {
    burst(mixer, out, {
      filter: 'lowpass',
      frequency: frequency + vary * 120,
      length: 0.14,
      peak: 0.4 - index * 0.12,
      delay: index * 0.07,
      offset: vary,
    })
  }
  felt(mixer, out, { at: beat(mixer), degree: 7, peak: 0.16 })
}

const wetness: Readonly<Record<SoundEvent['verb'], number>> = {
  footstep: 0.25,
  landing: 0.5,
  tap: 0.75,
  yell: 0.95,
  pebble: 0.6,
  chime: 0.9,
  roll: 0.4,
  flap: 0.6,
  cry: 1,
  crack: 0.5,
}

const echoLevel: Readonly<Record<SoundEvent['verb'], number>> = {
  footstep: 0,
  landing: 0.12,
  tap: 0.14,
  yell: 0.2,
  pebble: 0.1,
  chime: 0.05,
  roll: 0,
  flap: 0.08,
  cry: 0.2,
  crack: 0.1,
}

const echoes = (mixer: Mixer, out: AudioNode, event: SoundEvent) => {
  const level = echoLevel[event.verb]
  if (level <= 0) return
  const at = beat(mixer)
  const chord = event.notes.filter((_, index) => index % 2 === 0).slice(0, 3)
  for (const note of chord) {
    playNote(mixer, out, note.mat, { at, degree: note.degree, peak: level * 0.8 })
  }
}

const playSound = (mixer: Mixer, event: SoundEvent, listener: Point) => {
  const out = placeAt(mixer, placementOf(event, listener, wetness[event.verb]))
  const vary = noise(event.x * 0.13 + event.y * 0.71)
  echoes(mixer, out, event)
  switch (event.verb) {
    case 'footstep': {
      footstep(mixer, out, vary)
      return
    }
    case 'landing': {
      landing(mixer, out, event, vary)
      return
    }
    case 'tap': {
      tap(mixer, out)
      return
    }
    case 'yell': {
      yell(mixer, out, event)
      return
    }
    case 'pebble': {
      pebble(mixer, out, event, vary)
      return
    }
    case 'chime': {
      return
    }
    case 'roll': {
      clatter(mixer, out, vary)
      return
    }
    case 'flap': {
      flutter(mixer, out, vary)
      return
    }
    case 'crack': {
      crackle(mixer, out, vary)
      return
    }
    case 'cry':
  }
}

const tension = [261.63, 369.99, 493.88]

const screech = (mixer: Mixer, from: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(from, listener, 0.6))
  const at = beat(mixer)
  for (const frequency of tension) {
    bowed(mixer, out, { at, frequency, length: 0.75, peak: 0.13, swoop: 1 })
  }
  burst(mixer, out, {
    filter: 'bandpass',
    frequency: 3600,
    length: 0.35,
    peak: 0.12,
    delay: at - mixer.context.currentTime,
  })
}

const calm = (mixer: Mixer, from: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(from, listener, 0.8))
  const at = beat(mixer)
  bowed(mixer, out, { at, frequency: 392, length: 0.9, peak: 0.06, swoop: 1 })
  for (const degree of [5, 6, 8]) felt(mixer, out, { at, degree, peak: 0.1 })
}

const near = (mixer: Mixer, wet: number) => placeAt(mixer, { pan: 0, level: 1, wet })

const death = (mixer: Mixer) => {
  const out = near(mixer, 0.8)
  burst(mixer, out, { filter: 'lowpass', frequency: 500, length: 0.7, peak: 0.25 })
  const at = beat(mixer)
  for (const degree of [-5, -3, -1]) felt(mixer, out, { at, degree, peak: 0.22 })
}

const ending = (mixer: Mixer, kind: 'death' | 'escape') => {
  if (kind === 'death') death(mixer)
  else playFanfare(mixer)
}

const swish = (
  mixer: Mixer,
  sound: { frequency: number; length: number; peak: number; wet: number },
) => {
  burst(mixer, near(mixer, sound.wet), { filter: 'bandpass', ...sound })
}

const swishes = {
  jump: { frequency: 700, length: 0.12, peak: 0.12, wet: 0.1 },
  throw: { frequency: 1500, length: 0.09, peak: 0.18, wet: 0.2 },
} as const

const treasure = (mixer: Mixer, event: Extract<GameEvent, { kind: 'found' }>) => {
  const out = near(mixer, 0.6)
  const at = beat(mixer)
  const last = event.found === event.total
  const run = last ? [7, 9, 11, 14, 16, 18, 21] : [7, 9, 11, 14, 16]
  for (const [step, degree] of run.entries()) {
    marimba(mixer, out, { at: at + step * 0.08, degree, peak: 0.18 })
  }
  const bloom = at + run.length * 0.08
  for (const degree of last ? [14, 16, 18, 21] : [14, 18])
    glass(mixer, out, { at: bloom, degree, peak: 0.07 })
  felt(mixer, out, { at: bloom, degree: 0, peak: 0.22 })
}

const call = (mixer: Mixer, event: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(event, listener, 0.7))
  const at = beat(mixer)
  glass(mixer, out, { at, degree: 14, peak: 0.09 })
  glass(mixer, out, { at: at + grid * 2, degree: 16, peak: 0.06 })
}

const flare = (mixer: Mixer) => {
  const out = near(mixer, 0.7)
  burst(mixer, out, { filter: 'highpass', frequency: 1800, length: 0.6, peak: 0.18 })
  const at = beat(mixer)
  for (const degree of [7, 11, 14]) {
    bowed(mixer, out, {
      at,
      frequency: pitchOf(degree, currentKey()),
      length: 2.4,
      peak: 0.07,
      swoop: 0.04,
    })
  }
}

export const playEvent = (mixer: Mixer, event: GameEvent, listener: Point) => {
  if (isWorldEvent(event)) {
    playWorld(mixer, event, listener)
    return
  }
  switch (event.kind) {
    case 'sound': {
      playSound(mixer, event, listener)
      return
    }
    case 'silenced': {
      burst(mixer, placeAt(mixer, placementOf(event, listener, 0)), {
        filter: 'lowpass',
        frequency: 380,
        length: 0.1,
        peak: 0.14,
      })
      return
    }
    case 'alert': {
      screech(mixer, event.hunter, listener)
      return
    }
    case 'calm': {
      calm(mixer, event, listener)
      return
    }
    case 'jump':
    case 'throw': {
      swish(mixer, swishes[event.kind])
      return
    }
    case 'found': {
      treasure(mixer, event)
      return
    }
    case 'call': {
      call(mixer, event, listener)
      return
    }
    case 'flare': {
      flare(mixer)
      return
    }
    case 'death':
    case 'escape': {
      ending(mixer, event.kind)
      return
    }
    default:
  }
}
