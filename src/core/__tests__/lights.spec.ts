import { describe, expect, it } from 'vitest'
import { createHunter } from '../hunters'
import {
  burstSeeds,
  callStones,
  crackleStorms,
  glowStones,
  kindleStorms,
  lightCave,
  stepStorms,
  takeStorms,
} from '../lights'
import { tunings } from '../echoes.tunings'
import type { Game, GameEvent } from '../types'
import { eventKinds, faultsOf, fresh, idle, quietRoom, run } from './fixtures'

const dt = 1 / 60
const lit = { ...quietRoom, storms: [{ x: 109, y: 485 }] }
const far = { ...quietRoom, storms: [{ x: 600, y: 485 }] }
const hunter = createHunter({ x: 800, y: 460, minX: 740, maxX: 960 })

type Found = Extract<GameEvent, { kind: 'found' }>
const found = (count: number, total: number): Found => ({
  kind: 'found',
  x: 300,
  y: 470,
  found: count,
  total,
})

const aim = { ...idle, pebble: true }
const ready = (game: Game): Game => ({
  ...game,
  storms: game.storms.map((storm) => ({ ...storm, since: tunings.storm.every })),
})
const throwFrom = (game: Game, frames = 150): Game => run(run(game, aim, 5), idle, frames)
const held = (): Game => run(fresh(lit, 0), idle, 1)
const kindsOver = (game: Game, frames: number): readonly string[] =>
  Array.from({ length: frames }).reduce<{ game: Game; kinds: readonly string[] }>(
    (state) => {
      const next = run(state.game, idle, 1)
      return { game: next, kinds: [...state.kinds, ...eventKinds(next)] }
    },
    { game, kinds: [] },
  ).kinds

describe('storm seeds', () => {
  it('picks up a seed that the wanderer touches, and holds it without light', () => {
    const game = held()
    const again = run(game, idle, 1)
    expect([
      game.storms[0]?.state,
      game.player.holding,
      eventKinds(game).includes('grab'),
      game.lit,
      eventKinds(again).includes('grab'),
    ]).toStrictEqual(['held', true, true, 0, false])
  })

  it('picks up only the seed that the wanderer touches', () => {
    const two = {
      ...quietRoom,
      storms: [
        { x: 600, y: 485 },
        { x: 109, y: 485 },
      ],
    }
    expect(run(fresh(two, 0), idle, 1).storms.map((storm) => storm.state)).toStrictEqual([
      'lying',
      'held',
    ])
  })

  it('leaves a seed that nobody touches, that a dead wanderer touches, or that a full hand touches', () => {
    const waiting = run(fresh(far, 0), idle, 1)
    const dead = takeStorms({ ...fresh(lit, 0), status: 'dead' })
    const start = fresh(lit, 0)
    const full = takeStorms({ ...start, player: { ...start.player, holding: true } })
    expect([waiting, dead, full].map((game) => game.storms[0]?.state)).toStrictEqual([
      'lying',
      'lying',
      'lying',
    ])
  })

  it('throws the seed instead of a pebble, and the seed bursts into lightning at its first bounce', () => {
    const thrown = run(run(held(), aim, 5), idle, 1)
    const burst = throwFrom(held())
    expect([
      thrown.pebbles.map((pebble) => pebble.seed),
      thrown.player.holding,
      burst.storms[0]?.state,
      burst.pebbles,
      burst.lit > 0,
      burst.strokes.length > 20,
      kindsOver(run(held(), aim, 5), 150).filter((kind) => kind === 'storm'),
    ]).toStrictEqual([[true], false, 'burst', [], true, true, ['storm']])
  })

  it('throws a plain pebble with an empty hand', () => {
    const thrown = run(run(fresh(far, 0), aim, 5), idle, 1)
    expect([thrown.pebbles.map((pebble) => pebble.seed), thrown.storms[0]?.state]).toStrictEqual([
      [false],
      'lying',
    ])
  })

  it('bursts a seed that stops on a creature', () => {
    const game = { ...fresh(quietRoom, 0), hunters: [hunter] }
    const seed = {
      x: hunter.x + 10,
      y: hunter.y + 10,
      vx: 0,
      vy: 0,
      bounces: 0,
      age: 0,
      seed: true,
    }
    const burst = run({ ...game, pebbles: [seed] }, idle, 1)
    expect([eventKinds(burst).includes('storm'), burst.hunters, burst.lit > 0]).toStrictEqual([
      true,
      [],
      true,
    ])
  })

  it('bursts a seed that stops in the air, and keeps a seed that still flies', () => {
    const seed = { x: 300, y: 300, vx: 0, vy: 0, bounces: 0, age: 6, seed: true }
    const two = { ...lit, storms: [...lit.storms, { x: 600, y: 485 }] }
    const game = { ...fresh(two, 0), pebbles: [seed] }
    const burst = burstSeeds(game, [{ last: seed, next: undefined }])
    expect([
      burst.storms.map((storm) => storm.state),
      burstSeeds(game, [{ last: seed, next: seed }]).pebbles,
    ]).toStrictEqual([['burst', 'lying'], [seed]])
  })

  it('crackles at a fixed interval while it lies or is held, and stays quiet after it bursts', () => {
    const frames = Math.ceil((tunings.storm.every * 2) / dt) + 2
    const crackles = (game: Game) => kindsOver(game, frames).filter((kind) => kind === 'crackle')
    const lying = fresh(far, 0)
    expect([
      crackles(lying).length,
      crackles(held()).length,
      crackles(throwFrom(held())).length,
      (crackleStorms(ready(lying), dt).storms[0]?.revealed ?? 0) > 0,
    ]).toStrictEqual([2, 2, 0, true])
  })

  it('does not crackle in the hand of a partner', () => {
    const game = fresh(far, 0)
    const elsewhere = {
      ...game,
      storms: game.storms.map((storm) => ({ ...storm, state: 'held' as const })),
    }
    expect(eventKinds(crackleStorms(ready(elsewhere), dt))).not.toContain('crackle')
  })

  it('shows each creature while the lightning lasts, and then goes out', () => {
    const game = { ...throwFrom(held(), 60), hunters: [{ ...hunter, revealed: 0 }] }
    const burning = run(game, idle, 30)
    const out = run(game, idle, Math.ceil((tunings.storm.lasts + 1) / dt))
    expect([(burning.hunters[0]?.revealed ?? 0) > 0, burning.lit > 0, out.lit]).toStrictEqual([
      true,
      true,
      0,
    ])
  })

  it('shows a seed that a wave touches', () => {
    const yelled = run(
      fresh({ ...quietRoom, storms: [{ x: 250, y: 485 }] }, 0),
      { ...idle, pulse: true },
      30,
    )
    const heard = run(yelled, idle, 40)
    expect(heard.storms.some((storm) => storm.revealed > 0)).toBe(true)
  })

  it('reports a broken hand, crackle, throw, burst, light and burn', () => {
    const game = fresh(lit, 0)
    const broken = { ...game, player: { ...game.player, holding: 'no' as unknown as boolean } }
    const odd = { ...game, storms: game.storms.map((storm) => ({ ...storm, since: NaN })) }
    const seed = { x: 300, y: 300, vx: 0, vy: 0, bounces: -1, age: 0, seed: true }
    expect([
      faultsOf(takeStorms(broken)),
      faultsOf(crackleStorms(odd, dt)),
      faultsOf(run(run(broken, aim, 2), idle, 1)).includes('choose_throw'),
      faultsOf(burstSeeds(game, [{ last: seed, next: seed }])),
      faultsOf(lightCave(game, { x: NaN, y: 0 })),
      faultsOf(stepStorms({ ...game, storms: [], lit: NaN }, dt)),
    ]).toStrictEqual([
      ['take_storm'],
      ['crackle_storm'],
      true,
      ['burst_seed'],
      ['light_storm'],
      ['burn_storm'],
    ])
  })

  it('kindles only the storms of its events', () => {
    const game = fresh(far, 0)
    expect(kindleStorms({ ...game, events: [{ kind: 'jump' }] })).toStrictEqual({
      ...game,
      events: [{ kind: 'jump' }],
    })
  })
})

describe('echo stones', () => {
  const stony = { ...quietRoom, stones: [{ x: 600, y: 485 }] }

  it('lets a hidden stone call at a fixed interval, with a glint', () => {
    const game = fresh(stony, 0)
    const steps = Math.ceil(tunings.stoneGlow.every / dt) + 1
    const calls = Array.from({ length: steps }).reduce<{ game: Game; count: number }>(
      (state) => {
        const next = callStones({ ...state.game, events: [] }, dt)
        return {
          game: next,
          count: state.count + eventKinds(next).filter((kind) => kind === 'call').length,
        }
      },
      { game, count: 0 },
    )
    expect([
      calls.count,
      (calls.game.stones[0]?.since ?? 1) < 0.1,
      (calls.game.stones[0]?.revealed ?? 0) > 0,
    ]).toStrictEqual([1, true, true])
  })

  it('keeps a found stone quiet', () => {
    const game = fresh(stony, 0)
    const quiet = { ...game, stones: game.stones.map((stone) => ({ ...stone, found: true })) }
    expect(callStones(quiet, 10 * dt).stones).toStrictEqual(quiet.stones)
  })

  it('lights the cave near a found stone, and the whole cave for the last one', () => {
    const game = fresh(quietRoom, 0)
    const near = glowStones({ ...game, events: [found(1, 2)] })
    const last = glowStones({ ...game, events: [found(2, 2)] })
    expect([
      near.strokes.length > 0,
      near.strokes.length < last.strokes.length,
      near.lit,
      last.lit > 0,
    ]).toStrictEqual([true, true, 0, true])
  })

  it('finds a stone with its count, and glows around it', () => {
    const level = { ...quietRoom, stones: [{ x: 109, y: 485 }] }
    const game = run(fresh(level, 0), idle, 1)
    const event = game.events.find((item): item is Found => item.kind === 'found')
    expect([event?.found, event?.total, game.lit > 0]).toStrictEqual([1, 1, true])
  })

  it('reports a broken call and a broken glow', () => {
    const game = fresh(stony, 0)
    const odd = { ...game, stones: game.stones.map((stone) => ({ ...stone, since: NaN })) }
    expect([
      faultsOf(callStones(odd, dt)),
      faultsOf(glowStones({ ...game, events: [found(-1, 2)] })),
    ]).toStrictEqual([['call_stone'], ['glow_stone']])
  })
})
