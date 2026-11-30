import { noise } from '@/core/geometry'
import type { Player } from '@/core/types'
import { nearestDegree, pitchOf } from '@/core/music'
import { tuning } from '@/core/tuning'
import { placeAt, type Mixer } from './mixer'
import { beat, glass } from './instruments'

export interface Ambience {
  update: (player: Player) => void
}

const startDrone = (mixer: Mixer) => {
  const { context } = mixer
  const filter = context.createBiquadFilter()
  const level = context.createGain()
  const wobble = context.createOscillator()
  const depth = context.createGain()
  filter.type = 'lowpass'
  filter.frequency.value = 320
  level.gain.value = 0.045
  wobble.frequency.value = 0.06
  depth.gain.value = 140
  wobble.connect(depth)
  depth.connect(filter.frequency)
  filter.connect(level)
  level.connect(mixer.master)
  for (const [frequency, type] of [
    [65.41, 'sine'],
    [98, 'sine'],
    [130.81, 'triangle'],
  ] as const) {
    const oscillator = context.createOscillator()
    oscillator.type = type
    oscillator.frequency.value = frequency
    oscillator.connect(filter)
    oscillator.start()
  }
  wobble.start()
}

const startHum = (mixer: Mixer) => {
  const { context } = mixer
  const voice = context.createOscillator()
  const level = context.createGain()
  voice.type = 'triangle'
  voice.frequency.value = 180
  level.gain.value = 0
  voice.connect(level)
  level.connect(placeAt(mixer, { pan: 0, level: 1, wet: 0.3 }))
  voice.start()
  return { voice, level }
}

export const createAmbience = (mixer: Mixer): Ambience => {
  startDrone(mixer)
  const hum = startHum(mixer)
  const drips = { next: 1.5, count: 0 }
  return {
    update: (player) => {
      const now = mixer.context.currentTime
      const charge = player.charging
        ? Math.min(1, player.charge / (tuning.tapTime + tuning.fullCharge))
        : 0
      hum.level.gain.setTargetAtTime(charge * 0.16, now, 0.05)
      hum.voice.frequency.setTargetAtTime(pitchOf(nearestDegree(180 + charge * 260)), now, 0.02)
      if (now < drips.next) return
      drips.count += 1
      const vary = noise(drips.count * 3.7)
      const out = placeAt(mixer, { pan: vary * 1.6 - 0.8, level: 0.35 + vary * 0.3, wet: 1 })
      glass(mixer, out, { at: beat(mixer), degree: 12 + Math.floor(vary * 5), peak: 0.12 })
      drips.next = now + 2.5 + noise(drips.count * 5.3) * 5
    },
  }
}
