import type { Creature, Point } from '@/core/types'
import { beat, bowed, felt, glass } from './instruments'
import { placeAt, placementOf, type Mixer } from './mixer'
import { burst } from './voices'

const agony = [277.18, 392, 554.37]
const fall = 0.65

const hunterCry = (mixer: Mixer, out: AudioNode) => {
  const at = beat(mixer)
  const delay = at - mixer.context.currentTime
  for (const frequency of agony) {
    bowed(mixer, out, { at, frequency, length: fall, peak: 0.2, swoop: -7 })
  }
  burst(mixer, out, { filter: 'bandpass', frequency: 1800, length: 0.5, peak: 0.35, delay })
  burst(mixer, out, { filter: 'lowpass', frequency: 300, length: 0.8, peak: 0.4, delay })
  for (const degree of [-5, 0, 2]) felt(mixer, out, { at: at + fall, degree, peak: 0.2 })
  glass(mixer, out, { at: at + fall, degree: 7, peak: 0.06 })
}

const eyeShatter = (mixer: Mixer, out: AudioNode) => {
  const at = beat(mixer)
  const delay = at - mixer.context.currentTime
  burst(mixer, out, { filter: 'highpass', frequency: 5000, length: 0.3, peak: 0.45, delay })
  burst(mixer, out, { filter: 'bandpass', frequency: 2400, length: 0.15, peak: 0.35, delay })
  burst(mixer, out, { filter: 'lowpass', frequency: 260, length: 0.6, peak: 0.35, delay })
  for (const degree of [14, 11, 9]) glass(mixer, out, { at, degree, peak: 0.08 })
  felt(mixer, out, { at: at + 0.3, degree: -5, peak: 0.22 })
}

const spiderHiss = (mixer: Mixer, out: AudioNode) => {
  const at = beat(mixer)
  const delay = at - mixer.context.currentTime
  burst(mixer, out, { filter: 'highpass', frequency: 3800, length: 0.6, peak: 0.4, delay })
  for (const frequency of [880, 830.61]) {
    bowed(mixer, out, { at, frequency, length: 0.5, peak: 0.12, swoop: -12 })
  }
  felt(mixer, out, { at: at + 0.45, degree: -3, peak: 0.18 })
}

export const playCry = (mixer: Mixer, slain: Point & { creature: Creature }, listener: Point) => {
  const out = placeAt(mixer, { ...placementOf(slain, listener, 0.9), level: 1 })
  if (slain.creature === 'hunter') hunterCry(mixer, out)
  else if (slain.creature === 'spider') spiderHiss(mixer, out)
  else eyeShatter(mixer, out)
}
