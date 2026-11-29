import type { Mixer } from './mixer'

export interface Tone {
  type: OscillatorType
  from: number
  to: number
  length: number
  peak: number
  delay?: number
}

export interface Burst {
  filter: BiquadFilterType
  frequency: number
  length: number
  peak: number
  delay?: number
  offset?: number
}

const envelope = (
  mixer: Mixer,
  target: AudioNode,
  at: number,
  shape: { length: number; peak: number },
) => {
  const gain = mixer.context.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(shape.peak, at + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + shape.length)
  gain.connect(target)
  return gain
}

export const tone = (mixer: Mixer, target: AudioNode, spec: Tone) => {
  const at = mixer.context.currentTime + (spec.delay ?? 0)
  const oscillator = mixer.context.createOscillator()
  oscillator.type = spec.type
  oscillator.frequency.setValueAtTime(spec.from, at)
  oscillator.frequency.exponentialRampToValueAtTime(spec.to, at + spec.length)
  oscillator.connect(envelope(mixer, target, at, spec))
  oscillator.start(at)
  oscillator.stop(at + spec.length + 0.02)
}

export const burst = (mixer: Mixer, target: AudioNode, spec: Burst) => {
  const at = mixer.context.currentTime + (spec.delay ?? 0)
  const source = mixer.context.createBufferSource()
  const filter = mixer.context.createBiquadFilter()
  source.buffer = mixer.noise
  filter.type = spec.filter
  filter.frequency.value = spec.frequency
  filter.Q.value = 0.9
  source.connect(filter)
  filter.connect(envelope(mixer, target, at, spec))
  source.start(at, (spec.offset ?? 0) * 0.5)
  source.stop(at + spec.length + 0.02)
}

export const bell = (mixer: Mixer, target: AudioNode, base: number, peak: number) => {
  const partials = [1, 1.4983, 2, 2.9966]
  for (const [index, ratio] of partials.entries()) {
    const frequency = base * ratio
    const length = 2.8 - index * 0.5
    const level = peak / (index + 1)
    tone(mixer, target, {
      type: 'sine',
      from: frequency,
      to: frequency * 0.999,
      length,
      peak: level,
    })
    tone(mixer, target, {
      type: 'sine',
      from: frequency + 1.3,
      to: frequency + 1.2,
      length,
      peak: level * 0.5,
    })
  }
  tone(mixer, target, {
    type: 'sine',
    from: base * 6,
    to: base * 5.9,
    length: 0.06,
    peak: peak * 0.4,
  })
}
