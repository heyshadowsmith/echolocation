import { onBeat, pitchOf } from '@/core/music'
import type { InkMaterial } from '@/core/types'
import type { Mixer } from './mixer'

export interface Strike {
  at: number
  degree: number
  peak: number
}

interface Partial {
  frequency: number
  at: number
  length: number
  peak: number
  attack?: number
}

const partial = (mixer: Mixer, target: AudioNode, spec: Partial): OscillatorNode => {
  const { context } = mixer
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const attack = spec.attack ?? 0.003
  oscillator.frequency.value = spec.frequency
  gain.gain.setValueAtTime(0.0001, spec.at)
  gain.gain.exponentialRampToValueAtTime(spec.peak, spec.at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, spec.at + spec.length)
  oscillator.connect(gain)
  gain.connect(target)
  oscillator.start(spec.at)
  oscillator.stop(spec.at + spec.length + 0.05)
  return oscillator
}

export const beat = (mixer: Mixer, delay = 0): number => onBeat(mixer.context.currentTime + delay)

export const marimba = (mixer: Mixer, target: AudioNode, strike: Strike) => {
  const frequency = pitchOf(strike.degree)
  partial(mixer, target, { frequency, at: strike.at, length: 0.9, peak: strike.peak })
  partial(mixer, target, {
    frequency: frequency * 4,
    at: strike.at,
    length: 0.12,
    peak: strike.peak * 0.3,
  })
  partial(mixer, target, {
    frequency: frequency * 9.9,
    at: strike.at,
    length: 0.04,
    peak: strike.peak * 0.12,
  })
}

export const felt = (mixer: Mixer, target: AudioNode, strike: Strike) => {
  const frequency = pitchOf(strike.degree)
  const at = strike.at
  partial(mixer, target, { frequency, at, length: 1.4, peak: strike.peak, attack: 0.025 })
  partial(mixer, target, {
    frequency: frequency * 2,
    at,
    length: 0.6,
    peak: strike.peak * 0.18,
    attack: 0.02,
  })
}

export const glass = (mixer: Mixer, target: AudioNode, strike: Strike) => {
  const { context } = mixer
  const frequency = pitchOf(strike.degree)
  const carrier = partial(mixer, target, {
    frequency,
    at: strike.at,
    length: 2.4,
    peak: strike.peak,
  })
  const modulator = context.createOscillator()
  const depth = context.createGain()
  modulator.frequency.value = frequency * 3.5
  depth.gain.setValueAtTime(frequency * 1.6, strike.at)
  depth.gain.exponentialRampToValueAtTime(1, strike.at + 1.2)
  modulator.connect(depth)
  depth.connect(carrier.frequency)
  modulator.start(strike.at)
  modulator.stop(strike.at + 2.5)
}

const sour = (mixer: Mixer, target: AudioNode, strike: Strike) => {
  const frequency = pitchOf(strike.degree)
  partial(mixer, target, { frequency, at: strike.at, length: 0.7, peak: strike.peak * 0.6 })
  partial(mixer, target, {
    frequency: frequency * 2 ** (1 / 12),
    at: strike.at,
    length: 0.7,
    peak: strike.peak * 0.5,
  })
}

export const playNote = (mixer: Mixer, target: AudioNode, mat: InkMaterial, strike: Strike) => {
  switch (mat) {
    case 'stone': {
      marimba(mixer, target, strike)
      return
    }
    case 'moss': {
      felt(mixer, target, { ...strike, degree: strike.degree - 5 })
      return
    }
    case 'hazard': {
      sour(mixer, target, strike)
      return
    }
    case 'chime':
    case 'exit': {
      glass(mixer, target, strike)
    }
  }
}
