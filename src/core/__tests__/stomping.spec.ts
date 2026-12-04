import { describe, expect, it } from 'vitest'
import { createEye } from '../eyes'
import { createHunter } from '../hunters'
import { createSpider } from '../spiders'
import type { Eye, Game, GameEvent } from '../types'
import { eventKinds, faultsOf, idle, quietRoom, run, settled } from './fixtures'

const hunter = createHunter({ x: 300, y: 460, minX: 240, maxX: 400 })
const base = settled(quietRoom)

const above = (game: Game, x: number, y: number, vy: number): Game => ({
  ...game,
  player: { ...game.player, x, y, vy, grounded: false },
})

const step = (game: Game): Game => run(game, idle, 1)

type Slain = Extract<GameEvent, { kind: 'slain' }>

const slain = (game: Game) =>
  game.events
    .filter((event): event is Slain => event.kind === 'slain')
    .map((event) => event.creature)

describe('stomping', () => {
  it('squashes a hunter that the wanderer falls onto, and bounces the wanderer up', () => {
    const after = step(above({ ...base, hunters: [hunter] }, hunter.x + 8, 435, 300))
    expect([
      after.hunters,
      slain(after),
      after.player.vy < 0,
      after.status,
      eventKinds(after).includes('stomp'),
    ]).toStrictEqual([[], ['hunter'], true, 'playing', true])
  })

  it('squashes the creature whose top is nearest to the feet', () => {
    const low = { ...hunter, y: hunter.y + 6 }
    const after = step(above({ ...base, hunters: [low, hunter] }, hunter.x + 8, 435, 300))
    expect(after.hunters.map((item) => item.y)).toStrictEqual([hunter.y])
  })

  it('bursts a nest eye that the wanderer falls onto', () => {
    const nest = createEye({ x: 200, y: 483, minX: 40, maxX: 420, nest: true })
    const after = step(above({ ...base, eyes: [nest] }, 191, 445, 300))
    expect(after.eyes.map((eye) => eye.kind)).toStrictEqual(['hatchling', 'hatchling'])
  })

  it('squashes a spider that the wanderer falls onto', () => {
    const spider = createSpider({ x: 400, y: 300, minY: 100, maxY: 480, side: 1 })
    const top = spider.y - 14
    const after = step(above({ ...base, spiders: [spider] }, 400, top - 25, 300))
    expect(slain(after)).toStrictEqual(['spider'])
  })

  it('does not stomp a creature that the wanderer touches from below', () => {
    const charging = { ...hunter, mode: 'charge' as const }
    const after = step(above({ ...base, hunters: [charging] }, hunter.x + 8, 465, -200))
    expect([after.hunters.length, after.status]).toStrictEqual([1, 'dead'])
  })

  it('does not stomp a creature that the wanderer is deep inside', () => {
    const charging = { ...hunter, mode: 'charge' as const }
    const after = step(above({ ...base, hunters: [charging] }, hunter.x + 8, 460, 300))
    expect([after.hunters.length, after.status]).toStrictEqual([1, 'dead'])
  })

  it('reports a creature of an unknown kind', () => {
    const odd = {
      ...createEye({ x: 200, y: 483, minX: 40, maxX: 420 }),
      kind: 'bat',
    } as unknown as Eye
    expect(faultsOf(step(above({ ...base, eyes: [odd] }, 191, 445, 300)))).toContain(
      'stomp_creature',
    )
  })
})
