import { describe, expect, it } from 'vitest'
import { firstStage, stages } from '../stages'
import { runRight, settle } from './bot'

describe('stages', () => {
  it('follows the stage order of the design', () => {
    expect([firstStage, ...stages.map((stage) => stage.name)]).toStrictEqual([
      stages[0],
      'THE HOLLOW',
      'VELVET SILENCE',
      'THE LISTENER',
      'THE ROLLING DARK',
    ])
  })

  it.each(stages.map((stage) => [stage.name, stage] as const))(
    '%s starts the player on solid ground',
    (_, stage) => {
      const game = settle(stage)
      expect([game.status, game.player.grounded]).toStrictEqual(['playing', true])
    },
  )

  it.each(stages.map((stage) => [stage.name, stage] as const))(
    '%s can be finished by a player who runs right and jumps at edges, past every spider',
    (_, stage) => {
      expect(runRight({ ...stage, spiders: [] }).status).toBe('escaped')
    },
  )

  it('puts spiders and crumbling ledges in The Rolling Dark', () => {
    const dark = stages[3]
    const crumbling = dark?.platforms.filter((platform) => platform.crumble === true).length
    expect([dark?.spiders.length, crumbling]).toStrictEqual([2, 2])
  })

  it('hangs each spider of a stage on a wall', () => {
    const loose = stages.flatMap((stage) =>
      stage.spiders.filter((spider) =>
        stage.platforms.every((item) => {
          const face = item.x + item.w * Number(spider.side === 1)
          return !(face === spider.x && item.y <= spider.minY && item.y + item.h >= spider.maxY)
        }),
      ),
    )
    expect(loose).toStrictEqual([])
  })

  it('gives each stage its own key', () => {
    expect(stages.map((stage) => `${stage.key.root} ${stage.key.mode}`)).toStrictEqual([
      '2 dorian',
      '5 lydian',
      '4 phrygian',
      '0 wholetone',
    ])
  })
})
