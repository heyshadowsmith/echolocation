import { eyeBox, hatch } from './eyes'
import { centerOf, overlaps } from './geometry'
import { pebbleBox } from './pebbles'
import { spiderBox, spiderCenter } from './spiders'
import type { Creature, Game, GameEvent, Pebble, Pending, Point, Sound } from './types'

interface Kill {
  creature: Creature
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
  if (rolling !== undefined) return { creature: 'eye', index: eye, at: rolling }
  const spider = game.spiders.findIndex((target) => overlaps(box, spiderBox(target)))
  const crawling = game.spiders[spider]
  return crawling === undefined
    ? undefined
    : { creature: 'spider', index: spider, at: spiderCenter(crawling) }
}

const forget = (pending: readonly Pending[], index: number): readonly Pending[] =>
  pending.flatMap<Pending>((item) => {
    if (item.kind !== 'alert') return [item]
    if (item.hunter === index) return []
    return [item.hunter > index ? { ...item, hunter: item.hunter - 1 } : item]
  })

const forgetSpider = (pending: readonly Pending[], index: number): readonly Pending[] =>
  pending.flatMap<Pending>((item) => {
    if (item.kind !== 'skitter') return [item]
    if (item.spider === index) return []
    return [item.spider > index ? { ...item, spider: item.spider - 1 } : item]
  })

const remove = (game: Game, kill: Kill): Game => {
  switch (kill.creature) {
    case 'hunter': {
      return {
        ...game,
        hunters: game.hunters.filter((_, at) => at !== kill.index),
        pending: forget(game.pending, kill.index),
      }
    }
    case 'eye': {
      return {
        ...game,
        eyes: game.eyes.flatMap((eye, at) => {
          if (at !== kill.index) return [eye]
          return eye.nest === true ? hatch(eye) : []
        }),
      }
    }
    case 'spider': {
      return {
        ...game,
        spiders: game.spiders.filter((_, at) => at !== kill.index),
        pending: forgetSpider(game.pending, kill.index),
      }
    }
  }
}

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
