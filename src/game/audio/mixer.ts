import { noise } from '@/core/geometry'
import type { Point } from '@/core/types'

export interface Mixer {
  context: AudioContext
  master: GainNode
  send: GainNode
  noise: AudioBuffer
}

export interface Placement {
  pan: number
  level: number
  wet: number
}

const reverbSeconds = 2.8
const hearing = 1400

const impulse = (context: AudioContext): AudioBuffer => {
  const length = Math.round(context.sampleRate * reverbSeconds)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel)
    for (let index = 0; index < length; index += 1) {
      const fade = (1 - index / length) ** 2.6
      data[index] = (noise(index * 1.7 + channel * 9173) * 2 - 1) * fade
    }
  }
  return buffer
}

const noiseBuffer = (context: AudioContext): AudioBuffer => {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) data[index] = noise(index) * 2 - 1
  return buffer
}

const connectEcho = (context: AudioContext, send: AudioNode, master: AudioNode) => {
  const delay = context.createDelay(1)
  const feedback = context.createGain()
  const tone = context.createBiquadFilter()
  const level = context.createGain()
  delay.delayTime.value = 0.23
  feedback.gain.value = 0.32
  tone.type = 'lowpass'
  tone.frequency.value = 2200
  level.gain.value = 0.35
  send.connect(delay)
  delay.connect(tone)
  tone.connect(feedback)
  feedback.connect(delay)
  tone.connect(level)
  level.connect(master)
}

export const createMixer = (Context: typeof AudioContext): Mixer => {
  const context = new Context()
  const master = context.createGain()
  const limiter = context.createDynamicsCompressor()
  const reverb = context.createConvolver()
  const reverbLevel = context.createGain()
  const send = context.createGain()
  master.gain.value = 1
  limiter.threshold.value = -10
  limiter.ratio.value = 8
  reverb.buffer = impulse(context)
  reverbLevel.gain.value = 0.6
  master.connect(limiter)
  limiter.connect(context.destination)
  send.connect(reverb)
  reverb.connect(reverbLevel)
  reverbLevel.connect(master)
  connectEcho(context, send, master)
  return { context, master, send, noise: noiseBuffer(context) }
}

export const placementOf = (source: Point, listener: Point, wet: number): Placement => {
  const distance = Math.hypot(source.x - listener.x, source.y - listener.y)
  return {
    pan: Math.max(-0.9, Math.min(0.9, (source.x - listener.x) / 500)),
    level: Math.max(0.15, 1 - distance / hearing),
    wet,
  }
}

export const placeAt = (mixer: Mixer, placement: Placement): AudioNode => {
  const { context } = mixer
  const level = context.createGain()
  const panner = context.createStereoPanner()
  const wet = context.createGain()
  level.gain.value = placement.level
  panner.pan.value = placement.pan
  wet.gain.value = placement.wet
  level.connect(panner)
  panner.connect(mixer.master)
  panner.connect(wet)
  wet.connect(mixer.send)
  return level
}
