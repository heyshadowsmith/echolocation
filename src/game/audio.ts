import { noise } from '@/core/geometry'
import type { GameEvent } from '@/core/types'

interface Voice {
  context: AudioContext
  out: AudioNode
  noise: AudioBuffer
}

const envelope = (voice: Voice, peak: number, length: number): GainNode => {
  const gain = voice.context.createGain()
  const now = voice.context.currentTime
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
  gain.connect(voice.out)
  return gain
}

interface Tone {
  type: OscillatorType
  from: number
  to: number
  length: number
  peak: number
}

const tone = (voice: Voice, { type, from, to, length, peak }: Tone) => {
  const oscillator = voice.context.createOscillator()
  const now = voice.context.currentTime
  oscillator.type = type
  oscillator.frequency.setValueAtTime(from, now)
  oscillator.frequency.exponentialRampToValueAtTime(to, now + length)
  oscillator.connect(envelope(voice, peak, length))
  oscillator.start(now)
  oscillator.stop(now + length + 0.02)
}

const noiseBuffer = (context: AudioContext): AudioBuffer => {
  const buffer = context.createBuffer(1, context.sampleRate * 0.4, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) data[index] = noise(index) * 2 - 1
  return buffer
}

const burst = (voice: Voice, frequency: number, length: number, peak: number) => {
  const source = voice.context.createBufferSource()
  const filter = voice.context.createBiquadFilter()
  source.buffer = voice.noise
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  filter.Q.value = 0.9
  source.connect(filter)
  filter.connect(envelope(voice, peak, length))
  source.start()
  source.stop(voice.context.currentTime + length + 0.02)
}

const bellPartials = [523.25, 783.99, 1046.5, 1567.98]

const playSound = (voice: Voice, event: Extract<GameEvent, { kind: 'sound' }>) => {
  switch (event.verb) {
    case 'footstep': {
      burst(voice, 2600, 0.06, 0.5)
      tone(voice, { type: 'triangle', from: 420, to: 180, length: 0.09, peak: 0.45 })
      return
    }
    case 'landing': {
      burst(voice, 1100, 0.16, 0.25 + event.radius / 1000)
      tone(voice, { type: 'triangle', from: 300, to: 70, length: 0.3, peak: 0.4 })
      tone(voice, { type: 'sine', from: 140, to: 45, length: 0.35, peak: 0.35 })
      return
    }
    case 'tap': {
      tone(voice, { type: 'square', from: 2200, to: 1500, length: 0.07, peak: 0.25 })
      tone(voice, { type: 'sine', from: 1800, to: 1200, length: 0.1, peak: 0.4 })
      return
    }
    case 'clap': {
      burst(voice, 1800, 0.25, 0.6 + event.radius / 900)
      tone(voice, { type: 'sine', from: 1200, to: 300, length: 0.3, peak: 0.3 })
      return
    }
    case 'pebble': {
      tone(voice, { type: 'triangle', from: 1900, to: 1000, length: 0.08, peak: 0.45 })
      burst(voice, 3200, 0.04, 0.35)
      return
    }
    case 'chime': {
      for (const [index, partial] of bellPartials.entries()) {
        tone(voice, {
          type: 'sine',
          from: partial,
          to: partial * 0.998,
          length: 1.6,
          peak: 0.3 / (index + 1),
        })
      }
    }
  }
}

const screech = (voice: Voice) => {
  tone(voice, { type: 'sawtooth', from: 620, to: 380, length: 0.45, peak: 0.3 })
  tone(voice, { type: 'square', from: 655, to: 410, length: 0.45, peak: 0.2 })
}

const play = (voice: Voice, event: GameEvent) => {
  switch (event.kind) {
    case 'sound': {
      playSound(voice, event)
      return
    }
    case 'alert': {
      screech(voice)
      return
    }
    case 'resonance': {
      for (const partial of bellPartials)
        tone(voice, { type: 'sine', from: partial, to: partial, length: 2.2, peak: 0.2 })
      return
    }
    case 'death': {
      tone(voice, { type: 'sawtooth', from: 330, to: 60, length: 0.8, peak: 0.45 })
      return
    }
    case 'escape': {
      for (const partial of bellPartials)
        tone(voice, { type: 'triangle', from: partial / 2, to: partial, length: 1.2, peak: 0.2 })
      return
    }
    case 'throw': {
      burst(voice, 900, 0.08, 0.2)
      return
    }
    default:
  }
}

export interface Synth {
  resume: () => void
  play: (events: readonly GameEvent[]) => void
}

interface AudioWindow {
  AudioContext?: typeof AudioContext
  webkitAudioContext?: typeof AudioContext
}

interface AudioSessionNavigator {
  audioSession?: { type: string }
}

const playThroughSilentSwitch = () => {
  const { audioSession } = navigator as AudioSessionNavigator
  if (audioSession !== undefined) audioSession.type = 'playback'
}

const createVoice = (Context: typeof AudioContext): Voice => {
  const context = new Context()
  const out = context.createGain()
  const limiter = context.createDynamicsCompressor()
  out.gain.value = 1
  limiter.threshold.value = -10
  limiter.ratio.value = 8
  out.connect(limiter)
  limiter.connect(context.destination)
  return { context, out, noise: noiseBuffer(context) }
}

export const createSynth = (): Synth => {
  let voice: Voice | undefined
  return {
    resume: () => {
      const audio = globalThis as AudioWindow
      const Context = audio.AudioContext ?? audio.webkitAudioContext
      if (Context === undefined) return
      playThroughSilentSwitch()
      voice ??= createVoice(Context)
      if (voice.context.state !== 'running') void voice.context.resume()
    },
    play: (events) => {
      if (voice === undefined) return
      for (const event of events) play(voice, event)
    },
  }
}
