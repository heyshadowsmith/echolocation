import { chordAt, chordBeats, grid, onBeat, pitchOf, scaleOf } from '@/core/music'
import type { Key } from '@/core/types'
import type { Mixer } from './mixer'

export interface Pad {
  update: (key: Key) => void
}

const chordSeconds = grid * 8 * chordBeats
const swell = 2.2
const release = 1.4

interface Voice {
  frequency: number
  at: number
  peak: number
}

const startVoice = (mixer: Mixer, bus: AudioNode, voice: Voice): GainNode => {
  const { context } = mixer
  const gain = context.createGain()
  const end = voice.at + chordSeconds + swell
  gain.gain.setValueAtTime(0, voice.at)
  gain.gain.linearRampToValueAtTime(voice.peak, voice.at + swell)
  gain.gain.setValueAtTime(voice.peak, voice.at + chordSeconds)
  gain.gain.linearRampToValueAtTime(0, end)
  gain.connect(bus)
  for (const [type, cents] of [
    ['sine', 0],
    ['triangle', 6],
  ] as const) {
    const oscillator = context.createOscillator()
    oscillator.type = type
    oscillator.frequency.value = voice.frequency
    oscillator.detune.value = cents
    oscillator.connect(gain)
    oscillator.start(voice.at)
    oscillator.stop(end + 0.1)
  }
  return gain
}

const createBus = (mixer: Mixer): AudioNode => {
  const { context } = mixer
  const filter = context.createBiquadFilter()
  const wobble = context.createOscillator()
  const depth = context.createGain()
  const level = context.createGain()
  const wet = context.createGain()
  filter.type = 'lowpass'
  filter.frequency.value = 700
  wobble.frequency.value = 0.05
  depth.gain.value = 250
  level.gain.value = 1
  wet.gain.value = 0.5
  wobble.connect(depth)
  depth.connect(filter.frequency)
  wobble.start()
  filter.connect(level)
  level.connect(mixer.master)
  level.connect(wet)
  wet.connect(mixer.send)
  return filter
}

const playChord = (mixer: Mixer, bus: AudioNode, key: Key, chord: { bar: number; at: number }) => {
  const degrees = chordAt(chord.bar, key)
  const root = degrees[0] as number
  const bass = startVoice(mixer, bus, {
    frequency: pitchOf(root - scaleOf(key).length, key),
    at: chord.at,
    peak: 0.05,
  })
  const tones = degrees.map((degree) =>
    startVoice(mixer, bus, { frequency: pitchOf(degree, key), at: chord.at, peak: 0.028 }),
  )
  return [bass, ...tones]
}

const fadeOut = (mixer: Mixer, voices: readonly GainNode[]) => {
  const now = mixer.context.currentTime
  for (const voice of voices) {
    voice.gain.cancelScheduledValues(now)
    voice.gain.setValueAtTime(voice.gain.value, now)
    voice.gain.linearRampToValueAtTime(0, now + release)
  }
}

export const createPad = (mixer: Mixer): Pad => {
  const bus = createBus(mixer)
  const state = {
    next: onBeat(mixer.context.currentTime),
    bar: 0,
    key: undefined as Key | undefined,
    voices: [] as readonly GainNode[],
  }
  return {
    update: (key) => {
      const now = mixer.context.currentTime
      const changed =
        state.key !== undefined && (state.key.root !== key.root || state.key.mode !== key.mode)
      if (changed) {
        fadeOut(mixer, state.voices)
        state.next = onBeat(now)
        state.bar = 0
      }
      state.key = key
      if (now + 0.2 < state.next) return
      state.voices = playChord(mixer, bus, key, { bar: state.bar, at: state.next })
      state.bar += 1
      state.next += chordSeconds
    },
  }
}
