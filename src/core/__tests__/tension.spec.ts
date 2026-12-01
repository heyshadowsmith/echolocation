import { describe, expect, it } from 'vitest'
import { createEye } from '../eyes'
import { createSpider } from '../spiders'
import { tensionOf } from '../tension'
import type { Game } from '../types'
import { quietRoom, room, settled } from './fixtures'

const calm = settled(quietRoom)
const hunted = settled(room)

const withHunterMode = (game: Game, mode: 'charge' | 'search'): Game => ({
  ...game,
  hunters: game.hunters.map((hunter) => ({ ...hunter, mode })),
})

describe('tensionOf', () => {
  it('rises near a spider, and rises high while a spider rushes', () => {
    const spider = createSpider({ x: 140, y: 470, side: -1, minY: 300, maxY: 480 })
    const near = { ...calm, spiders: [spider] }
    const rushing = { ...calm, spiders: [{ ...spider, mode: 'rush' as const }] }
    expect([tensionOf(near) > 0, tensionOf(rushing)]).toStrictEqual([true, 0.8])
  })

  it('is calm with nothing around', () => {
    expect(tensionOf(calm)).toBe(0)
  })

  it('rises when a hunter on patrol is near', () => {
    const near = { ...hunted, player: { ...hunted.player, x: hunted.hunters[0]?.x ?? 0 } }
    expect(tensionOf(near)).toBeCloseTo(0.35, 1)
  })

  it('stays calm when a hunter on patrol is far', () => {
    expect(tensionOf(hunted)).toBe(0)
  })

  it('is high while a hunter searches, and highest while it charges', () => {
    expect([
      tensionOf(withHunterMode(hunted, 'search')),
      tensionOf(withHunterMode(hunted, 'charge')),
    ]).toStrictEqual([0.7, 1])
  })

  it('rises when a rolling eye is close', () => {
    const eye = createEye({ x: calm.player.x + 9, y: calm.player.y + 15, minX: 40, maxX: 400 })
    expect(tensionOf({ ...calm, eyes: [eye] })).toBeCloseTo(0.5)
  })

  it('ignores a rolling eye far away', () => {
    const eye = createEye({ x: 900, y: 488, minX: 740, maxX: 960 })
    expect(tensionOf({ ...calm, eyes: [eye] })).toBe(0)
  })
})
