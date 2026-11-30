import { noise } from '@/core/geometry'
import type { Mixer } from './mixer'

export interface Pluck {
  at: number
  frequency: number
  peak: number
}

const ringSeconds = 1.8
const sustain = 1.1
const cache = new Map<string, AudioBuffer>()

const excite = (data: Float32Array, period: number, seed: number) => {
  const raw = Array.from({ length: period + 1 }, (_, index) => noise(seed + index * 3.17) * 2 - 1)
  for (let index = 0; index < period; index += 1) {
    data[index] = ((raw[index] ?? 0) + (raw[index + 1] ?? 0)) * 0.5
  }
}

const periodOf = (context: BaseAudioContext, frequency: number): number =>
  Math.max(2, Math.round(context.sampleRate / frequency - 0.5))

const stringOf = (context: BaseAudioContext, frequency: number): AudioBuffer => {
  const period = periodOf(context, frequency)
  const id = `${String(context.sampleRate)}:${String(period)}`
  const held = cache.get(id)
  if (held !== undefined) return held
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.round(rate * ringSeconds), rate)
  const data = buffer.getChannelData(0)
  const loss = Math.exp(-1 / (frequency * sustain))
  excite(data, period, frequency)
  for (let index = period; index < data.length; index += 1) {
    data[index] = loss * 0.5 * ((data[index - period] ?? 0) + (data[index - period - 1] ?? 0))
  }
  cache.set(id, buffer)
  return buffer
}

export const harp = (mixer: Mixer, target: AudioNode, pluck: Pluck) => {
  const { context } = mixer
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = stringOf(context, pluck.frequency)
  source.playbackRate.value =
    (pluck.frequency * (periodOf(context, pluck.frequency) + 0.5)) / context.sampleRate
  gain.gain.value = pluck.peak
  source.connect(gain)
  gain.connect(target)
  source.start(pluck.at)
}
