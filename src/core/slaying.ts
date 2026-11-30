import { eyeBox } from './eyes'
import { centerOf, overlaps } from './geometry'
import { pebbleBox } from './pebbles'
import type { Game, GameEvent, Pebble, Pending, Point, Sound } from './types'

interface Kill {
  creature: 'hunter' | 'eye'
  index: number
  at: Point
}

interface Slaying {
  game: Game
  sounds: readonly Sound[]
}

const victimOf = (game: Game, pebble: Pebble): Kill | undefined => {
  const box = pebbleBox(pebble)
  const hunter = game.hunters.findIndex((target) => overlaps(box, target))
  const found = game.hunters[hunter]
  if (found !== undefined) return { creature: 'hunter', index: hunter, at: centerOf(found) }
  const eye = game.eyes.findIndex((target) => overlaps(box, eyeBox(target)))
  const rolling = game.eyes[eye]
  return rolling === undefined ? undefined : { creature: 'eye', index: eye, at: rolling }
}

const forget = (pending: readonly Pending[], index: number): readonly Pending[] =>
  pending.flatMap<Pending>((item) => {
    if (item.kind !== 'alert') return [item]
    if (item.hunter === index) return []
    return [item.hunter > index ? { ...item, hunter: item.hunter - 1 } : item]
  })

const remove = (game: Game, kill: Kill): Game =>
  kill.creature === 'hunter'
    ? {
        ...game,
        hunters: game.hunters.filter((_, at) => at !== kill.index),
        pending: forget(game.pending, kill.index),
      }
    : { ...game, eyes: game.eyes.filter((_, at) => at !== kill.index) }

const cryOf = (kill: Kill): Sound => ({ ...kill.at, verb: 'cry', surface: 'air', intensity: 1 })

const slay = (state: Slaying, pebble: Pebble): Slaying => {
  const kill = victimOf(state.game, pebble)
  if (kill === undefined) {
    return { ...state, game: { ...state.game, pebbles: [...state.game.pebbles, pebble] } }
  }
  const event: GameEvent = { kind: 'slain', creature: kill.creature, ...kill.at }
  const removed = remove(state.game, kill)
  return {
    game: { ...removed, events: [...removed.events, event] },
    sounds: [...state.sounds, cryOf(kill)],
  }
}

export const strikeCreatures = (game: Game): Slaying =>
  game.pebbles.reduce<Slaying>((state, pebble) => slay(state, pebble), {
    game: { ...game, pebbles: [] },
    sounds: [],
  })
