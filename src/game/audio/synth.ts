import { centerOf } from '@/core/geometry'
import type { Game } from '@/core/types'
import { createAmbience, type Ambience } from './ambience'
import { playEvent } from './foley'
import { createMixer, type Mixer } from './mixer'

export interface Synth {
  resume: () => void
  frame: (game: Game) => void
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

interface Engine {
  mixer: Mixer
  ambience: Ambience
}

export const createSynth = (): Synth => {
  let engine: Engine | undefined
  return {
    resume: () => {
      const audio = globalThis as AudioWindow
      const Context = audio.AudioContext ?? audio.webkitAudioContext
      if (Context === undefined) return
      playThroughSilentSwitch()
      if (engine === undefined) {
        const mixer = createMixer(Context)
        engine = { mixer, ambience: createAmbience(mixer) }
      }
      if (engine.mixer.context.state !== 'running') void engine.mixer.context.resume()
    },
    frame: (game) => {
      if (engine === undefined) return
      const listener = centerOf(game.player)
      for (const event of game.events) playEvent(engine.mixer, event, listener)
      engine.ambience.update(game.player)
    },
  }
}
