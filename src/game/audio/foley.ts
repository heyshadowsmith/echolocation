import { noise } from '@/core/geometry'
import type { GameEvent, Point } from '@/core/types'
import { placeAt, placementOf, type Mixer } from './mixer'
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
    frequency: 1300,
    length: 0.22,
    peak: 0.25 + force * 0.3,
    offset: vary,
  })
  tone(mixer, out, { type: 'sine', from: 170, to: 45, length: 0.4, peak: 0.35 + force * 0.15 })
  tone(mixer, out, { type: 'triangle', from: 320, to: 90, length: 0.22, peak: 0.3 })
  burst(mixer, out, {
    filter: 'bandpass',
    frequency: 3200,
    length: 0.05,
    peak: 0.2,
    delay: 0.035,
    offset: 1 - vary,
  })
}

const tap = (mixer: Mixer, out: AudioNode) => {
  tone(mixer, out, { type: 'sine', from: 2100, to: 1350, length: 0.09, peak: 0.42 })
  tone(mixer, out, { type: 'square', from: 2600, to: 1900, length: 0.035, peak: 0.12 })
}

const clap = (mixer: Mixer, out: AudioNode, event: SoundEvent) => {
  burst(mixer, out, { filter: 'bandpass', frequency: 2400, length: 0.06, peak: 0.85 })
  burst(mixer, out, {
    filter: 'bandpass',
    frequency: 1100,
    length: 0.28,
    peak: 0.4 + event.radius / 1300,
  })
  tone(mixer, out, { type: 'sine', from: 1500, to: 320, length: 0.35, peak: 0.25 })
}

const pebble = (mixer: Mixer, out: AudioNode, vary: number) => {
  tone(mixer, out, { type: 'triangle', from: 1800 + vary * 500, to: 1000, length: 0.07, peak: 0.4 })
  tone(mixer, out, { type: 'sine', from: 3100 + vary * 300, to: 2600, length: 0.05, peak: 0.2 })
  burst(mixer, out, { filter: 'bandpass', frequency: 4000, length: 0.03, peak: 0.3, offset: vary })
}

const clatter = (mixer: Mixer, out: AudioNode, vary: number) => {
  for (const [index, delay] of [0, 0.05, 0.11].entries()) {
    burst(mixer, out, {
      filter: 'bandpass',
      frequency: 900 + vary * 500 + index * 150,
      length: 0.035,
      peak: 0.28,
      delay,
      offset: vary,
    })
  }
  tone(mixer, out, { type: 'triangle', from: 190, to: 120, length: 0.12, peak: 0.2 })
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

const playSound = (mixer: Mixer, event: SoundEvent, listener: Point) => {
  const out = placeAt(mixer, placementOf(event, listener, wetness[event.verb]))
  const vary = noise(event.x * 0.13 + event.y * 0.71)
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
      pebble(mixer, out, vary)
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

const screech = (mixer: Mixer, from: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(from, listener, 0.6))
  tone(mixer, out, { type: 'sawtooth', from: 640, to: 380, length: 0.55, peak: 0.26 })
  tone(mixer, out, { type: 'sawtooth', from: 671, to: 398, length: 0.55, peak: 0.2 })
  tone(mixer, out, { type: 'square', from: 320, to: 180, length: 0.5, peak: 0.12 })
  burst(mixer, out, { filter: 'bandpass', frequency: 3600, length: 0.4, peak: 0.25 })
}

const near = (mixer: Mixer, wet: number) => placeAt(mixer, { pan: 0, level: 1, wet })

const death = (mixer: Mixer) => {
  const out = near(mixer, 0.8)
  tone(mixer, out, { type: 'sawtooth', from: 330, to: 55, length: 0.9, peak: 0.3 })
  tone(mixer, out, { type: 'sine', from: 110, to: 30, length: 1.2, peak: 0.4 })
  burst(mixer, out, { filter: 'lowpass', frequency: 700, length: 0.9, peak: 0.3 })
}

const escape = (mixer: Mixer) => {
  const out = near(mixer, 0.9)
  for (const [index, ratio] of [1, 1.4983, 2, 2.9966].entries()) {
    const frequency = chimeNote * ratio
    tone(mixer, out, {
      type: 'triangle',
      from: frequency,
      to: frequency,
      length: 1.4,
      peak: 0.18,
      delay: index * 0.09,
    })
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
