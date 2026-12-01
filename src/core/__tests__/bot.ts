import { createGame, stepGame } from '../game'
import { overlaps } from '../geometry'
import type { Game, Level } from '../types'
import { idle } from './fixtures'

interface Bot {
  game: Game
  hold: number
  held: boolean
  dir: number
}

const solidAt = (game: Game, x: number, y: number): boolean =>
  game.level.platforms.some(
    (platform) => platform.mat !== 'hazard' && overlaps({ x, y, w: 2, h: 2 }, platform),
  )

const groundBelow = (game: Game, x: number, depth: number): boolean => {
  const feet = game.player.y + game.player.h
  return game.level.platforms.some(
    (platform) =>
      platform.mat !== 'hazard' &&
      platform.x <= x &&
      platform.x + platform.w >= x &&
      platform.y + platform.h > feet &&
      platform.y < feet + depth,
  )
}

const needsFlap = (game: Game): boolean => {
  const { player } = game
  const front = player.x + player.w
  const ready = !player.grounded && !player.flapped && player.vy > -80 && player.vy < 60
  const chasm = () => [50, 90].every((ahead) => !groundBelow(game, front + ahead, 420))
  const ledge = () => solidAt(game, front + 12, player.y + player.h - 4)
  return ready && (chasm() || ledge())
}

const needsKick = (game: Game): boolean => {
  const { player } = game
  const tall = (x: number) =>
    solidAt(game, x, player.y + player.h / 2) && solidAt(game, x, player.y - 40)
  const beside = tall(player.x + player.w + 2) || tall(player.x - 3)
  return !player.grounded && (player.cling !== 0 || player.vy > 120) && beside
}

const needsJump = (game: Game, ahead: number): boolean => {
  const { player } = game
  const front = player.x + player.w
  const chasm =
    player.grounded && [100, 140, 180].every((far) => !groundBelow(game, front + ahead + far, 420))
  const reach = Number(chasm) * 4 + Number(!chasm) * ahead
  const edge = !solidAt(game, front + reach, player.y + player.h + 5)
  const wall = solidAt(game, player.x + player.w + 12, player.y + 10)
  const eye = game.eyes.some((rolling) => {
    const gap = rolling.x - rolling.radius - (player.x + player.w)
    return gap > 0 && gap < 70 && Math.abs(rolling.y + rolling.radius - (player.y + player.h)) < 4
  })
  return player.grounded && (edge || wall || eye)
}

const botStep = (bot: Bot, ahead: number): Bot => {
  const flap = needsFlap(bot.game) || needsKick(bot.game)
  const press = flap && !bot.held
  const release = flap && bot.held
  const fresh = needsJump(bot.game, ahead) && bot.hold <= 0
  const steady = !press && !release
  const hold =
    Number(press) * 16 + Number(steady && fresh) * 22 + Number(steady && !fresh) * (bot.hold - 1)
  const { player } = bot.game
  const kicking = player.lock > 0
  const dir =
    Number(player.grounded) +
    Number(!player.grounded && kicking) * (Math.sign(player.vx) || bot.dir) +
    Number(!player.grounded && !kicking) * bot.dir
  const controls = { ...idle, right: dir >= 0, left: dir < 0, jump: hold > 0 }
  return { game: stepGame(bot.game, controls, 1 / 60), hold, held: hold > 0, dir }
}

export const runRight = (level: Level, ahead = 30): Game =>
  Array.from({ length: 60 * 60 }).reduce<Bot>((bot) => botStep(bot, ahead), {
    game: createGame(level, 0),
    hold: 0,
    held: false,
    dir: 1,
  }).game

export const finishes = (level: Level): boolean =>
  [30, 6].some((ahead) => runRight(level, ahead).status === 'escaped')

export const settle = (level: Level): Game =>
  Array.from({ length: 30 }).reduce<Game>(
    (current) => stepGame(current, idle, 1 / 60),
    createGame(level, 0),
  )
