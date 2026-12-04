import { describe, expect, it } from 'vitest'
import { createGame, stepGame } from '../game'
import { alertSpider, createSpider, spiderBox, stepSpider } from '../spiders'
import { strikeCreatures } from '../slaying'
import { emitSound } from '../sounds'
import type { Game, GameEvent, Pending, Wave } from '../types'
import { idle, quietRoom, run } from './fixtures'

const spot = { x: 730, y: 300, side: -1 as const, minY: 200, maxY: 480 }
const spider = createSpider(spot)
const still: readonly Wave[] = []

type Skitter = Extract<Pending, { kind: 'skitter' }>

const lair = (spiders = [spot]): Game => createGame({ ...quietRoom, spiders }, 0)

const crawlFor = (start: typeof spider, dt: number) => stepSpider(start, still, 1, dt).value

describe('stepSpider', () => {
  it('crawls down its wall, and turns back at the end', () => {
    const down = crawlFor(spider, 0.25)
    const turned = crawlFor({ ...spider, y: 479 }, 0.25)
    expect([down.y, turned.y, turned.dir]).toStrictEqual([309.5, 480, -1])
  })

  it('turns back at the top of its wall', () => {
    const up = crawlFor({ ...spider, y: 201, dir: -1 }, 0.25)
    expect([up.y, up.dir]).toStrictEqual([200, 1])
  })

  it('rushes to the height of a sound, waits, and crawls again', () => {
    const alerted = alertSpider(spider, { x: 0, y: 9999 }).value
    const rushing = crawlFor(alerted, 0.1)
    const arrived = crawlFor({ ...rushing, y: 470 }, 0.1)
    const waited = Array.from({ length: 6 }).reduce<typeof spider>(
      (current) => crawlFor(current, 0.25),
      arrived,
    )
    expect([alerted.targetY, rushing.y, arrived.mode, waited.mode]).toStrictEqual([
      480,
      326,
      'wait',
      'crawl',
    ])
  })

  it('rushes up its wall to a sound above it', () => {
    const rushing = crawlFor(alertSpider(spider, { x: 0, y: 0 }).value, 0.1)
    expect([rushing.y, rushing.dir]).toStrictEqual([274, -1])
  })

  it('shows itself when a wave passes it', () => {
    const wave: Wave = { x: 700, y: 300, radius: 300, born: 0, verb: 'tap' }
    expect(stepSpider(spider, [wave], 0.03, 1 / 60).value.revealed).toBeGreaterThan(0)
  })

  it('sits on the open side of its wall', () => {
    expect(spiderBox(spider)).toStrictEqual({ x: 712, y: 291, w: 18, h: 18 })
  })
})

describe('a spider in the game', () => {
  it('hears a yell and scuttles toward it', () => {
    const game = lair()
    const yelled = { ...game, player: { ...game.player, x: 600, y: 470 } }
    const after = run(run(yelled, { ...idle, pulse: true }, 30), idle, 30)
    const kinds = after.spiders.map((item) => item.mode)
    expect(kinds).not.toStrictEqual(['crawl'])
  })

  it('kills the player who touches it', () => {
    const game = lair()
    const touching = { ...game, player: { ...game.player, x: 700, y: 285 } }
    expect(stepGame(touching, idle, 1 / 60).status).toBe('dead')
  })

  it('dies when a pebble hits it, and forgets its own skitter', () => {
    const game = lair([{ ...spot, y: 220 }, spot, { ...spot, y: 450 }])
    const target = { x: 0, y: 0 }
    const pending: readonly Pending[] = [
      { kind: 'skitter', at: 9, spider: 0, target },
      { kind: 'skitter', at: 9, spider: 1, target },
      { kind: 'skitter', at: 9, spider: 2, target },
      { kind: 'alert', at: 9, hunter: 0, target },
    ]
    const pebble = { x: 721, y: 300, vx: 0, vy: 0, bounces: 0, age: 0, seed: false }
    const after = strikeCreatures({ ...game, pending, pebbles: [pebble] }).game
    const skitters = after.pending
      .filter((item): item is Skitter => item.kind === 'skitter')
      .map((item) => item.spider)
    const slain = after.events.filter(
      (event): event is Extract<GameEvent, { kind: 'slain' }> => event.kind === 'slain',
    )
    expect([after.spiders.length, skitters, slain.map((event) => event.creature)]).toStrictEqual([
      2,
      [0, 1],
      ['spider'],
    ])
  })

  it('reports a hearing that breaks the contract', () => {
    const game = lair()
    const lost = { ...game, events: [], player: { ...game.player, x: NaN } }
    const after = emitSound(lost, { x: 700, y: 300, verb: 'tap', surface: 'air', intensity: 0 })
    expect(after.events.map((event) => event.kind)).toContain('violation')
  })

  it('sends only the spider that heard the sound', () => {
    const game = lair([spot, { ...spot, y: 450 }])
    const pending: readonly Pending[] = [{ kind: 'skitter', at: 0, spider: 1, target: game.player }]
    const after = stepGame({ ...game, pending }, idle, 1 / 60)
    expect(after.spiders.map((item) => item.mode)).toStrictEqual(['crawl', 'rush'])
  })

  it('ignores a skitter for a spider that is gone', () => {
    const game = lair()
    const pending: readonly Pending[] = [{ kind: 'skitter', at: 0, spider: 5, target: game.player }]
    expect(stepGame({ ...game, pending }, idle, 1 / 60).spiders[0]?.mode).toBe('crawl')
  })
})
