import { noise } from '@/core/geometry'
import { grid } from '@/core/music'
import type { GameEvent, Point } from '@/core/types'
import { placeAt, placementOf, type Mixer } from './mixer'
import { beat, bowed, felt, glass, marimba, playNote } from './instruments'
import { bell, burst, tone } from './voices'

type SoundEvent = Extract<GameEvent, { kind: 'sound' }>

const chimeNote = 523.25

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

const clap = (mixer: Mixer, out: AudioNode, event: SoundEvent) => {
  burst(mixer, out, { filter: 'bandpass', frequency: 2400, length: 0.05, peak: 0.6 })
  burst(mixer, out, { filter: 'bandpass', frequency: 1100, length: 0.18, peak: 0.25 })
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

const wetness: Readonly<Record<SoundEvent['verb'], number>> = {
  footstep: 0.25,
  landing: 0.5,
  tap: 0.75,
  clap: 0.95,
  pebble: 0.6,
  chime: 0.9,
  roll: 0.4,
}

const echoLevel: Readonly<Record<SoundEvent['verb'], number>> = {
  footstep: 0,
  landing: 0.12,
  tap: 0.14,
  clap: 0.2,
  pebble: 0.1,
  chime: 0.05,
  roll: 0,
}

const echoes = (mixer: Mixer, out: AudioNode, event: SoundEvent) => {
  const level = echoLevel[event.verb]
  if (level <= 0) return
  for (const [index, note] of event.notes.entries()) {
    const at = beat(mixer, note.delay)
    playNote(mixer, out, note.mat, { at, degree: note.degree, peak: level * (1 - index * 0.07) })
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
    case 'clap': {
      clap(mixer, out, event)
      return
    }
    case 'pebble': {
      pebble(mixer, out, event, vary)
      return
    }
    case 'chime': {
      bell(mixer, out, chimeNote, 0.3)
      return
    }
    case 'roll': {
      clatter(mixer, out, vary)
    }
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
  const start = beat(mixer)
  for (const [index, degree] of [5, 3, 2, 1, -2].entries()) {
    felt(mixer, out, { at: start + index * grid * 2, degree, peak: 0.32 })
  }
}

const escape = (mixer: Mixer) => {
  const out = near(mixer, 0.9)
  const start = beat(mixer)
  for (const [index, degree] of [5, 7, 8, 10, 12, 15].entries()) {
    glass(mixer, out, { at: start + index * grid, degree, peak: 0.16 })
  }
}

export const playEvent = (mixer: Mixer, event: GameEvent, listener: Point) => {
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
    case 'resonance': {
      bell(mixer, placeAt(mixer, placementOf(event, listener, 0.95)), chimeNote, 0.25)
      return
    }
    case 'jump': {
      burst(mixer, near(mixer, 0.1), {
        filter: 'bandpass',
        frequency: 700,
        length: 0.12,
        peak: 0.12,
      })
      return
    }
    case 'throw': {
      burst(mixer, near(mixer, 0.2), {
        filter: 'bandpass',
        frequency: 1500,
        length: 0.09,
        peak: 0.18,
      })
      return
    }
    case 'death': {
      death(mixer)
      return
    }
    case 'escape': {
      escape(mixer)
      return
    }
    case 'violation':
  }
}
