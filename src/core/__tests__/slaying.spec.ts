import { describe, expect, it } from 'vitest'
import { createGame, stepGame } from '../game'
import { centerOf } from '../geometry'
import { createHunter } from '../hunters'
import { strikeCreatures } from '../slaying'
import type { Game, GameEvent, Pending, Point } from '../types'
import { idle, quietRoom, room, settled } from './fixtures'

type SoundEvent = Extract<GameEvent, { kind: 'sound' }>
type SlainEvent = Extract<GameEvent, { kind: 'slain' }>
type Alert = Extract<Pending, { kind: 'alert' }>

const pebbleAt = (at: Point) => ({ ...at, vx: 0, vy: 0, bounces: 0, age: 0, seed: false })

const strike = (game: Game, at: Point): Game =>
  stepGame({ ...game, pebbles: [pebbleAt(at)] }, idle, 1 / 60)

const cries = (game: Game) =>
  game.events
    .filter((event): event is SoundEvent => event.kind === 'sound' && event.verb === 'cry')
    .map((event) => event.radius)

const slain = (game: Game) =>
  game.events
    .filter((event): event is SlainEvent => event.kind === 'slain')
    .map((event) => event.creature)

const alerts = (game: Game) =>
  game.pending.filter((item): item is Alert => item.kind === 'alert').map((item) => item.hunter)

const lone = createHunter({ x: 800, y: 460, minX: 740, maxX: 960 })
const two = createHunter({ x: 300, y: 460, minX: 240, maxX: 400 })
const three = createHunter({ x: 500, y: 460, minX: 440, maxX: 600 })
const hunted = (hunters: Game['hunters']): Game => ({ ...settled(quietRoom), hunters })

describe('strikeCreatures', () => {
  it('kills a hunter that a pebble hits, with a loud cry', () => {
    const after = strike(hunted([lone]), centerOf(lone))
    expect([after.hunters, after.pebbles, slain(after), cries(after)]).toStrictEqual([
      [],
      [],
      ['hunter'],
      [480],
    ])
  })

  it('kills an eye that a pebble hits, with a loud cry', () => {
    const level = { ...quietRoom, eyes: [{ x: 200, y: 488, minX: 40, maxX: 420 }] }
    const after = strike(createGame(level, 0), { x: 200, y: 488 })
    expect([after.eyes, slain(after), cries(after)]).toStrictEqual([[], ['eye'], [480]])
  })

  it('lets another hunter hear the cry and charge to it', () => {
    const after = strike(hunted([lone, three]), centerOf(lone))
    expect(alerts(after)).toStrictEqual([0])
  })

  it('keeps a pebble that hits nothing', () => {
    const after = strike(settled(room), { x: 300, y: 300 })
    expect([after.pebbles.length, slain(after)]).toStrictEqual([1, []])
  })

  it('forgets the alerts of a slain hunter, and keeps the others in order', () => {
    const target = { x: 0, y: 0 }
    const pending: readonly Pending[] = [
      ...[0, 1, 2].map((hunter) => ({ kind: 'alert' as const, at: 9, hunter, target })),
      { kind: 'strike', at: 9, chime: 0, verb: 'yell' },
    ]
    const game = { ...hunted([lone, two, three]), pending, pebbles: [pebbleAt(centerOf(two))] }
    const after = strikeCreatures(game).game
    expect([alerts(after), after.pending.length]).toStrictEqual([[0, 1], 3])
  })
})
