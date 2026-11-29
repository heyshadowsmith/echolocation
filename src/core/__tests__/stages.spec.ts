import { describe, expect, it } from 'vitest'
import { createGame, stepGame } from '../game'
import { overlaps } from '../geometry'
import { firstStage, stages } from '../stages'
import type { Game, Level } from '../types'
import { idle } from './fixtures'

interface Bot {
  game: Game
  hold: number
}

const solidAt = (game: Game, x: number, y: number): boolean =>
  game.level.platforms.some(
    (platform) => platform.mat !== 'hazard' && overlaps({ x, y, w: 2, h: 2 }, platform),
  )

const needsJump = (game: Game): boolean => {
  const { player } = game
  const edge = !solidAt(game, player.x + player.w + 30, player.y + player.h + 5)
  const wall = solidAt(game, player.x + player.w + 12, player.y + 10)
  return player.grounded && (edge || wall)
}

const botStep = (bot: Bot): Bot => {
  const hold = Math.max(bot.hold - 1, Number(needsJump(bot.game)) * 22)
  const controls = { ...idle, right: true, jump: hold > 0 }
  return { game: stepGame(bot.game, controls, 1 / 60), hold }
}

const runRight = (level: Level): Game =>
  Array.from({ length: 60 * 30 }).reduce<Bot>((bot) => botStep(bot), {
    game: createGame(level, 0),
    hold: 0,
  }).game

describe('stages', () => {
  it('follows the stage order of the design', () => {
    expect([firstStage, ...stages.map((stage) => stage.name)]).toStrictEqual([
      stages[0],
      'THE HOLLOW',
      'VELVET SILENCE',
      'THE LISTENER',
    ])
  })

  it.each(stages.map((stage) => [stage.name, stage] as const))(
    '%s starts the player on solid ground',
    (_, stage) => {
      const game = Array.from({ length: 30 }).reduce<Game>(
        (current) => stepGame(current, idle, 1 / 60),
        createGame(stage, 0),
      )
      expect([game.status, game.player.grounded]).toStrictEqual(['playing', true])
    },
  )

  it.each(stages.map((stage) => [stage.name, stage] as const))(
    '%s can be finished by a player who runs right and jumps at edges',
    (_, stage) => {
      expect(runRight(stage).status).toBe('escaped')
    },
  )
})
