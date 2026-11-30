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
    '%s can be finished by a player who runs right and jumps at edges',
    (_, stage) => {
      expect(runRight(stage).status).toBe('escaped')
    },
  )

  it('gives each stage its own key', () => {
    expect(stages.map((stage) => `${stage.key.root} ${stage.key.mode}`)).toStrictEqual([
      '2 dorian',
      '5 lydian',
      '4 phrygian',
      '0 wholetone',
    ])
  })
})
