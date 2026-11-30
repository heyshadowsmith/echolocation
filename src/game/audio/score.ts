import { noise } from '@/core/geometry'
import { grid, scaleOf } from '@/core/music'
import { tensionOf } from '@/core/tension'
import type { Game } from '@/core/types'
import { felt, glass, marimba } from './instruments'
import { placeAt, type Mixer } from './mixer'
import { burst } from './voices'

export interface Score {
  update: (game: Game) => void
}

interface Layers {
  calm: number
  heart: number
  pulse: number
}

const lookahead = 0.12
const bar = 32

const approach = (value: number, target: number): number => value + (target - value) * 0.04

const targetsOf = (game: Game): Layers => {
  const tension = game.status === 'playing' ? tensionOf(game) : 0
  return {
    calm: game.status === 'playing' ? 1 - tension : 0,
    heart: tension >= 0.15 ? Math.min(1, tension * 1.6) : 0,
    pulse: tension >= 0.6 ? 1 : 0,
  }
}

interface Step {
  index: number
  at: number
  out: AudioNode
  layers: Layers
}

const calmLayer = (mixer: Mixer, step: Step, size: number) => {
  if (step.index % 16 !== 0 || noise(step.index * 1.37) > 0.55 || step.layers.calm < 0.05) return
  const degree = size + Math.floor(noise(step.index * 2.91) * (size + 2))
  glass(mixer, step.out, { at: step.at, degree, peak: 0.06 * step.layers.calm })
}

const heartLayer = (mixer: Mixer, step: Step, size: number) => {
  const beat = step.index % bar
  if (step.layers.heart < 0.05 || (beat !== 0 && beat !== 3 && beat !== 16 && beat !== 19)) return
  const strong = beat === 0 || beat === 16
  felt(mixer, step.out, {
    at: step.at,
    degree: -size,
    peak: (strong ? 0.26 : 0.16) * step.layers.heart,
  })
}

const pulseLayer = (mixer: Mixer, step: Step) => {
  if (step.layers.pulse < 0.05) return
  if (step.index % 4 === 0) {
    const degree = step.index % 16 === 12 ? 1 : 0
    marimba(mixer, step.out, { at: step.at, degree, peak: 0.12 * step.layers.pulse })
  }
  if (step.index % 2 === 0) {
    burst(mixer, step.out, {
      filter: 'highpass',
      frequency: 6000,
      length: 0.03,
      peak: 0.05 * step.layers.pulse,
      delay: step.at - mixer.context.currentTime,
    })
  }
}

export const createScore = (mixer: Mixer): Score => {
  const out = placeAt(mixer, { pan: 0, level: 1, wet: 0.45 })
  const layers: Layers = { calm: 0, heart: 0, pulse: 0 }
  const clock = { next: Math.ceil(mixer.context.currentTime / grid) * grid }
  return {
    update: (game) => {
      const targets = targetsOf(game)
      layers.calm = approach(layers.calm, targets.calm)
      layers.heart = approach(layers.heart, targets.heart)
      layers.pulse = approach(layers.pulse, targets.pulse)
      const size = scaleOf(game.level.key).length
      const horizon = mixer.context.currentTime + lookahead
      for (; clock.next < horizon; clock.next += grid) {
        const step: Step = { index: Math.round(clock.next / grid), at: clock.next, out, layers }
        calmLayer(mixer, step, size)
        heartLayer(mixer, step, size)
        pulseLayer(mixer, step)
      }
    },
  }
}
