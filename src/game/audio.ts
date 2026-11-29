import { noise } from '@/core/geometry'
import type { GameEvent } from '@/core/types'

interface Voice {
  context: AudioContext
  out: AudioNode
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
  source.buffer = noiseBuffer(voice.context)
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  filter.Q.value = 1.4
  source.connect(filter)
  filter.connect(envelope(voice, peak, length))
  source.start()
  source.stop(voice.context.currentTime + length + 0.02)
}

const bellPartials = [523.25, 783.99, 1046.5, 1567.98]

const playSound = (voice: Voice, event: Extract<GameEvent, { kind: 'sound' }>) => {
  switch (event.verb) {
    case 'footstep': {
      tone(voice, { type: 'triangle', from: 190, to: 90, length: 0.07, peak: 0.18 })
      return
    }
    case 'landing': {
      tone(voice, {
        type: 'sine',
        from: 140,
        to: 38,
        length: 0.35,
        peak: 0.3 + event.radius / 1200,
      })
      return
    }
    case 'tap': {
      tone(voice, { type: 'square', from: 2400, to: 1400, length: 0.03, peak: 0.08 })
      return
    }
    case 'clap': {
      burst(voice, 1800, 0.22, 0.35 + event.radius / 1500)
      tone(voice, { type: 'sine', from: 900, to: 160, length: 0.3, peak: 0.12 })
      return
    }
    case 'pebble': {
      tone(voice, { type: 'triangle', from: 1300, to: 700, length: 0.05, peak: 0.12 })
      return
    }
    case 'chime': {
      for (const [index, partial] of bellPartials.entries()) {
        tone(voice, {
          type: 'sine',
          from: partial,
          to: partial * 0.998,
          length: 1.6,
          peak: 0.06 / (index + 1),
        })
      }
    }
  }
}

const screech = (voice: Voice) => {
  tone(voice, { type: 'sawtooth', from: 620, to: 380, length: 0.45, peak: 0.09 })
  tone(voice, { type: 'square', from: 655, to: 410, length: 0.45, peak: 0.06 })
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
        tone(voice, { type: 'sine', from: partial, to: partial, length: 2.2, peak: 0.05 })
      return
    }
    case 'death': {
      tone(voice, { type: 'sawtooth', from: 220, to: 40, length: 0.8, peak: 0.2 })
      return
    }
    case 'escape': {
      for (const partial of bellPartials)
        tone(voice, { type: 'triangle', from: partial / 2, to: partial, length: 1.2, peak: 0.05 })
      return
    }
    case 'throw': {
      burst(voice, 600, 0.08, 0.05)
      return
    }
    default:
  }
}

export interface Synth {
  resume: () => void
  play: (events: readonly GameEvent[]) => void
}

export const createSynth = (): Synth => {
  let voice: Voice | undefined
  return {
    resume: () => {
      if (!('AudioContext' in globalThis)) return
      if (voice === undefined) {
        const context = new AudioContext()
        const out = context.createGain()
        out.gain.value = 0.7
        out.connect(context.destination)
        voice = { context, out }
      }
      void voice.context.resume()
    },
    play: (events) => {
      if (voice === undefined) return
      for (const event of events) play(voice, event)
    },
  }
}
