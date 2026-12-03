import type { GameEvent, Point } from '@/core/types'
import { playCry } from './cries'
import { beat, felt } from './instruments'
import { placeAt, placementOf, type Mixer } from './mixer'
import { burst } from './voices'

export const crackle = (mixer: Mixer, out: AudioNode, vary: number) => {
  for (const [index, frequency] of [5200, 3400, 6100].entries()) {
    burst(mixer, out, {
      filter: 'highpass',
      frequency: frequency + vary * 600,
      length: 0.03,
      peak: 0.3 - index * 0.06,
      delay: index * 0.045 + vary * 0.02,
      offset: vary,
    })
  }
  burst(mixer, out, { filter: 'lowpass', frequency: 240, length: 0.25, peak: 0.18, offset: vary })
}

const collapse = (mixer: Mixer, at: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(at, listener, 0.8))
  burst(mixer, out, { filter: 'lowpass', frequency: 180, length: 0.9, peak: 0.45 })
  for (const step of [0, 1, 2, 3, 4]) {
    burst(mixer, out, {
      filter: 'bandpass',
      frequency: 900 + step * 350,
      length: 0.05,
      peak: 0.18,
      delay: 0.08 + step * 0.11,
      offset: step / 5,
    })
  }
  felt(mixer, out, { at: beat(mixer), degree: -7, peak: 0.2 })
}

const skitter = (mixer: Mixer, at: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(at, listener, 0.4))
  for (const step of [0, 1, 2, 3, 4, 5, 6, 7]) {
    burst(mixer, out, {
      filter: 'bandpass',
      frequency: 4200 + (step % 3) * 700,
      length: 0.012,
      peak: 0.16,
      delay: step * 0.035,
      offset: step / 8,
    })
  }
}

const thud = (mixer: Mixer, at: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(at, listener, 0.6))
  burst(mixer, out, { filter: 'lowpass', frequency: 140, length: 0.35, peak: 0.5 })
  crackle(mixer, out, 0.3)
}

const shatter = (mixer: Mixer, at: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(at, listener, 0.8))
  for (const step of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    burst(mixer, out, {
      filter: 'bandpass',
      frequency: 2600 + (step % 4) * 900,
      length: 0.04,
      peak: 0.22 - step * 0.015,
      delay: step * 0.03 + (step % 3) * 0.012,
      offset: step / 9,
    })
  }
}

const worldKinds = ['slain', 'collapse', 'skitter', 'opened', 'struck'] as const

type WorldEvent = Extract<GameEvent, { kind: (typeof worldKinds)[number] }>

export const isWorldEvent = (event: GameEvent): event is WorldEvent =>
  (worldKinds as readonly string[]).includes(event.kind)

export const playWorld = (mixer: Mixer, event: WorldEvent, listener: Point) => {
  switch (event.kind) {
    case 'slain': {
      playCry(mixer, event, listener)
      return
    }
    case 'struck': {
      thud(mixer, { x: event.x, y: event.y + event.h / 2 }, listener)
      return
    }
    case 'opened': {
      shatter(mixer, { x: event.x, y: event.y + event.h / 2 }, listener)
      collapse(mixer, { x: event.x, y: event.y + event.h / 2 }, listener)
      return
    }
    case 'collapse': {
      collapse(mixer, { x: event.x + event.w / 2, y: event.y }, listener)
      return
    }
    case 'skitter': {
      skitter(mixer, event, listener)
    }
  }
}
