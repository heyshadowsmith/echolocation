import { chordAt, chordBeats, grid, onBeat, pitchOf, scaleOf } from '@/core/music'
import type { Key } from '@/core/types'
import type { Mixer } from './mixer'

export interface Pad {
  update: (key: Key, stones: number) => void
}

const chordSeconds = grid * 8 * chordBeats
const swell = 2.2
const release = 1.4
const choirPeak = 0.09

interface Voice {
  frequency: number
  at: number
  peak: number
}

interface Bus {
  low: AudioNode
  choir: AudioNode
}

type Timbre = readonly (readonly [type: OscillatorType, cents: number])[]

const warm: Timbre = [
  ['sine', 0],
  ['triangle', 6],
]

const choral: Timbre = [
  ['sawtooth', -9],
  ['sawtooth', 0],
  ['sawtooth', 8],
]

const startVoice = (mixer: Mixer, bus: AudioNode, voice: Voice, timbre: Timbre): GainNode => {
  const { context } = mixer
  const gain = context.createGain()
  const end = voice.at + chordSeconds + swell
  gain.gain.setValueAtTime(0, voice.at)
  gain.gain.linearRampToValueAtTime(voice.peak, voice.at + swell)
  gain.gain.setValueAtTime(voice.peak, voice.at + chordSeconds)
  gain.gain.linearRampToValueAtTime(0, end)
  gain.connect(bus)
  for (const [type, cents] of timbre) {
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

const output = (mixer: Mixer, wetness: number): AudioNode => {
  const level = mixer.context.createGain()
  const wet = mixer.context.createGain()
  wet.gain.value = wetness
  level.connect(mixer.master)
  level.connect(wet)
  wet.connect(mixer.send)
  return level
}

const formants = [
  [1, 520, 6, 1],
  [2, 900, 7, 0.45],
  [3, 2500, 9, 0.12],
] as const

const createChoir = (mixer: Mixer, wobble: AudioNode): AudioNode => {
  const { context } = mixer
  const input = context.createGain()
  const out = output(mixer, 0.7)
  for (const [index, frequency, q, gain] of formants) {
    const band = context.createBiquadFilter()
    const level = context.createGain()
    band.type = 'bandpass'
    band.frequency.value = frequency
    band.Q.value = q
    level.gain.value = gain
    if (index === 1) wobble.connect(band.frequency)
    input.connect(band)
    band.connect(level)
    level.connect(out)
  }
  return input
}

const createBus = (mixer: Mixer): Bus => {
  const { context } = mixer
  const filter = context.createBiquadFilter()
  const wobble = context.createOscillator()
  const depth = context.createGain()
  const vowel = context.createGain()
  filter.type = 'lowpass'
  filter.frequency.value = 700
  wobble.frequency.value = 0.05
  depth.gain.value = 250
  vowel.gain.value = 150
  wobble.connect(depth)
  wobble.connect(vowel)
  depth.connect(filter.frequency)
  wobble.start()
  filter.connect(output(mixer, 0.5))
  return { low: filter, choir: createChoir(mixer, vowel) }
}

const playChord = (
  mixer: Mixer,
  bus: Bus,
  key: Key,
  chord: { bar: number; at: number; stones: number },
) => {
  const degrees = chordAt(chord.bar, key, chord.stones)
  const root = degrees[0] as number
  const bass = startVoice(
    mixer,
    bus.low,
    { frequency: pitchOf(root - scaleOf(key).length, key), at: chord.at, peak: 0.05 },
    warm,
  )
  const tones = degrees.map((degree) =>
    startVoice(
      mixer,
      bus.choir,
      { frequency: pitchOf(degree, key), at: chord.at, peak: choirPeak },
      choral,
    ),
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
    update: (key, stones) => {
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
      state.voices = playChord(mixer, bus, key, { bar: state.bar, at: state.next, stones })
      state.bar += 1
      state.next += chordSeconds
    },
  }
}
