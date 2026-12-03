import { centerOf } from '@/core/geometry'
import { scaleOf } from '@/core/music'
import type { Game, Point } from '@/core/types'
import { createAmbience, type Ambience } from './ambience'
import { createChimes, type Chimes } from './chimes'
import { playEvent } from './foley'
import { beat, felt, glass, marimba, useKey } from './instruments'
import { createMixer, placeAt, type Mixer } from './mixer'
import { createScore, type Score } from './score'

export interface Synth {
  resume: () => void
  suspend: () => void
  frame: (game: Game) => void
  arrive: () => void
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
  score: Score
  chimes: Chimes
  jumps: number
}

const motif = [0, 2, 4, 2, 5, 4, 7]

const jumpNote = (engine: Engine, game: Game) => {
  const size = scaleOf(game.level.key).length
  const degree = size + (motif[engine.jumps % motif.length] ?? 0)
  engine.jumps += 1
  marimba(engine.mixer, placeAt(engine.mixer, { pan: 0, level: 1, wet: 0.35 }), {
    at: beat(engine.mixer),
    degree,
    peak: 0.15,
  })
}

const ringChimes = (chimes: Chimes, game: Game, listener: Point) => {
  for (const event of game.events) {
    if (event.kind === 'resonance') chimes.strike(event, listener)
    if (event.kind === 'sound' && event.verb === 'chime') chimes.pulse(event, listener)
  }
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
        engine = {
          mixer,
          ambience: createAmbience(mixer),
          score: createScore(mixer),
          chimes: createChimes(mixer),
          jumps: 0,
        }
      }
      if (engine.mixer.context.state !== 'running') void engine.mixer.context.resume()
    },
    arrive: () => {
      if (engine === undefined) return
      const { mixer } = engine
      const out = placeAt(mixer, { pan: 0, level: 1, wet: 0.9 })
      const at = beat(mixer)
      felt(mixer, out, { at, degree: 0, peak: 0.16 })
      for (const degree of [7, 11]) glass(mixer, out, { at, degree, peak: 0.08 })
    },
    suspend: () => {
      if (engine !== undefined) void engine.mixer.context.suspend()
    },
    frame: (game) => {
      if (engine === undefined) return
      const listener = centerOf(game.player)
      useKey(game.level.key)
      for (const event of game.events) playEvent(engine.mixer, event, listener)
      if (game.events.some((event) => event.kind === 'jump')) jumpNote(engine, game)
      ringChimes(engine.chimes, game, listener)
      const stones = game.stones.filter((stone) => stone.found).length
      engine.ambience.update(game.player, game.level.key, stones)
      engine.score.update(game)
    },
  }
}
