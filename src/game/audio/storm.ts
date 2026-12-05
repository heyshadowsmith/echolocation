import type { GameEvent, Point } from '@/core/types'
import { glass, beat, felt } from './instruments'
import { placeAt, placementOf, type Mixer } from './mixer'
import { burst } from './voices'

const clicks = [0, 0.03, 0.05, 0.11, 0.14, 0.2, 0.23] as const

const crackleSound = (mixer: Mixer, event: Point, listener: Point) => {
  const out = placeAt(mixer, placementOf(event, listener, 0.5))
  for (const [index, delay] of clicks.entries()) {
    burst(mixer, out, {
      filter: 'highpass',
      frequency: 3000 + index * 150,
      length: 0.008,
      peak: 0.3,
      delay,
      offset: index / clicks.length,
    })
  }
}

const grabSound = (mixer: Mixer) => {
  const out = placeAt(mixer, { pan: 0, level: 1, wet: 0.4 })
  const at = beat(mixer)
  glass(mixer, out, { at, degree: 11, peak: 0.08 })
  glass(mixer, out, { at, degree: 14, peak: 0.06 })
  felt(mixer, out, { at, degree: -5, peak: 0.18 })
}

const rolls = [0, 0.6, 1.9] as const

const thunder = (mixer: Mixer, event: Point, listener: Point) => {
  const out = placeAt(mixer, { ...placementOf(event, listener, 0.9), level: 1 })
  for (const [index, delay] of rolls.entries()) {
    const fade = 1 - index * 0.3
    burst(mixer, out, {
      filter: 'highpass',
      frequency: 1400,
      length: 0.09,
      peak: 0.5 * fade,
      delay,
    })
    burst(mixer, out, {
      filter: 'lowpass',
      frequency: 160,
      length: 2.6,
      peak: 0.45 * fade,
      delay: delay + 0.12,
      offset: index / rolls.length,
    })
  }
}

export const playStorm = (mixer: Mixer, event: GameEvent, listener: Point): boolean => {
  if (event.kind === 'crackle') crackleSound(mixer, event, listener)
  if (event.kind === 'grab') grabSound(mixer)
  if (event.kind === 'storm') thunder(mixer, event, listener)
  return event.kind === 'crackle' || event.kind === 'grab' || event.kind === 'storm'
}
