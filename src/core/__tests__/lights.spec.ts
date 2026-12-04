import { describe, expect, it } from 'vitest'
import { createHunter } from '../hunters'
import { callStones, glowStones, kindleFlares, lightCave, stepFlares } from '../lights'
import { tunings } from '../echoes.tunings'
import type { Game, GameEvent } from '../types'
import { eventKinds, faultsOf, fresh, idle, quietRoom, run } from './fixtures'

const dt = 1 / 60
const lit = { ...quietRoom, flares: [{ x: 109, y: 485 }] }
const far = { ...quietRoom, flares: [{ x: 600, y: 485 }] }
const hunter = createHunter({ x: 800, y: 460, minX: 740, maxX: 960 })

type Found = Extract<GameEvent, { kind: 'found' }>
const found = (count: number, total: number): Found => ({
  kind: 'found',
  x: 300,
  y: 470,
  found: count,
  total,
})

describe('flares', () => {
  it('lights the whole cave when the wanderer touches a flare, one time', () => {
    const game = run(fresh(lit, 0), idle, 1)
    const again = run(game, idle, 1)
    expect([
      game.flares[0]?.taken,
      eventKinds(game).includes('flare'),
      game.lit > 0,
      game.strokes.length > 20,
      eventKinds(again).includes('flare'),
    ]).toStrictEqual([true, true, true, true, false])
  })

  it('shows each creature while the flare burns, and then goes out', () => {
    const game = {
      ...run(fresh(lit, 0), idle, 1),
      hunters: [{ ...hunter, revealed: 0 }],
    }
    const burning = run(game, idle, 60)
    const out = run(game, idle, Math.ceil((tunings.flare.lasts + 1) / dt))
    expect([(burning.hunters[0]?.revealed ?? 0) > 0, burning.lit > 0, out.lit]).toStrictEqual([
      true,
      true,
      0,
    ])
  })

  it('lights only the flare that the wanderer touches', () => {
    const game = run(
      fresh(
        {
          ...quietRoom,
          flares: [
            { x: 600, y: 485 },
            { x: 109, y: 485 },
          ],
        },
        0,
      ),
      idle,
      1,
    )
    expect(game.flares.map((flare) => flare.taken)).toStrictEqual([false, true])
  })

  it('leaves a flare that nobody touches, and one that a dead wanderer touches', () => {
    const waiting = run(fresh(far, 0), idle, 1)
    const dead = stepFlares({ ...fresh(lit, 0), status: 'dead' }, dt)
    expect([waiting.flares[0]?.taken, dead.flares[0]?.taken, dead.lit]).toStrictEqual([
      false,
      false,
      0,
    ])
  })

  it('shows a flare that a wave touches', () => {
    const yelled = run(
      fresh({ ...quietRoom, flares: [{ x: 250, y: 485 }] }, 0),
      { ...idle, pulse: true },
      30,
    )
    const heard = run(yelled, idle, 40)
    expect(heard.flares.some((flare) => flare.revealed > 0)).toBe(true)
  })

  it('reports a broken flare, a broken light and a broken burn', () => {
    const game = fresh(lit, 0)
    const odd = {
      ...game,
      flares: [{ x: 109, y: 485, taken: 'no' as unknown as boolean, revealed: 0 }],
    }
    expect([
      faultsOf(stepFlares(odd, dt)),
      faultsOf(lightCave(game, { x: NaN, y: 0 })),
      faultsOf(stepFlares({ ...game, flares: [], lit: NaN }, dt)),
    ]).toStrictEqual([['take_flare'], ['light_flare'], ['burn_flare']])
  })

  it('kindles only the flares of its events', () => {
    const game = fresh(far, 0)
    expect(kindleFlares({ ...game, events: [{ kind: 'jump' }] })).toStrictEqual({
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
