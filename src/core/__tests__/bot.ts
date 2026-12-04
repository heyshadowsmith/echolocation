import { createGame, stepGame } from '../game'
import { overlaps } from '../geometry'
import { band } from '../maze-parts'
import type { Game, Level, Point } from '../types'
import { idle } from './fixtures'

interface Bot {
  game: Game
  hold: number
  held: boolean
  dir: number
}

interface Route {
  ahead: number
  waypoints: readonly Point[]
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

const frontOf = (game: Game, face: number): number =>
  game.player.x + (game.player.w * (face + 1)) / 2

const needsFlap = (game: Game, face: number): boolean => {
  const { player } = game
  const front = frontOf(game, face)
  const ready = !player.grounded && !player.flapped && player.vy > -80 && player.vy < 60
  const chasm = () => [50, 90].every((ahead) => !groundBelow(game, front + face * ahead, 420))
  const ledge = () => solidAt(game, front + face * 12, player.y + player.h - 4)
  return ready && (chasm() || ledge())
}

const needsKick = (game: Game): boolean => {
  const { player } = game
  const tall = (x: number) =>
    solidAt(game, x, player.y + player.h / 2) && solidAt(game, x, player.y - 40)
  const beside = tall(player.x + player.w + 2) || tall(player.x - 3)
  return !player.grounded && (player.cling !== 0 || player.vy > 120) && beside
}

const needsJump = (game: Game, ahead: number, face: number): boolean => {
  const { player } = game
  const front = frontOf(game, face)
  const chasm =
    player.grounded &&
    [100, 140, 180].every((far) => !groundBelow(game, front + face * (ahead + far), 420))
  const reach = Number(chasm) * 4 + Number(!chasm) * ahead
  const edge = !solidAt(game, front + face * reach, player.y + player.h + 5)
  const wall = solidAt(game, front + face * 12, player.y + 10)
  const eye = game.eyes.some((rolling) => {
    const gap = face * (rolling.x - front) - rolling.radius
    return gap > 0 && gap < 70 && Math.abs(rolling.y + rolling.radius - (player.y + player.h)) < 4
  })
  return player.grounded && (edge || wall || eye)
}

interface Aim {
  face: number
  near: boolean
  steer: number
}

const aimOf = (game: Game, waypoints: readonly Point[]): Aim => {
  const { player } = game
  const row = Math.min(waypoints.length - 1, Math.floor((player.y + player.h) / band))
  const target = waypoints[row] as Point
  const dx = target.x - (player.x + player.w / 2)
  const face = Math.sign(dx) || 1
  return {
    face,
    near: row < waypoints.length - 1 && Math.abs(dx) < 100,
    steer: face * Number(Math.abs(dx) >= 4),
  }
}

const nearby = (game: Game): Game => {
  const { player, level } = game
  const platforms = level.platforms.filter(
    (platform) =>
      platform.x < player.x + 320 &&
      platform.x + platform.w > player.x - 320 &&
      platform.y < player.y + 480 &&
      platform.y + platform.h > player.y - 160,
  )
  return { ...game, level: { ...level, platforms } }
}

const botStep = (bot: Bot, route: Route): Bot => {
  const view = nearby(bot.game)
  const aim = aimOf(bot.game, route.waypoints)
  const far = !aim.near
  const flap = far && (needsFlap(view, aim.face) || needsKick(view))
  const press = flap && !bot.held
  const release = flap && bot.held
  const fresh = far && needsJump(view, route.ahead, aim.face) && bot.hold <= 0
  const steady = !press && !release
  const hold =
    Number(press) * 16 +
    Number(steady && fresh) * 22 +
    Number(steady && !fresh) * Math.max(0, bot.hold - 1) * Number(far)
  const { player } = bot.game
  const kicking = player.lock > 0
  const loose = !player.grounded && far
  const dir =
    Number(aim.near) * aim.steer +
    Number(far && player.grounded) * aim.face +
    Number(loose && kicking) * (Math.sign(player.vx) || bot.dir) +
    Number(loose && !kicking) * bot.dir
  const controls = { ...idle, right: dir > 0, left: dir < 0, jump: hold > 0 }
  return { game: stepGame(bot.game, controls, 1 / 60), hold, held: hold > 0, dir }
}

type Move = (bot: Bot, route: Route) => Bot

const moves: readonly Move[] = [botStep, (bot) => bot]

const runRoute = (level: Level, route: Route): Game =>
  Array.from({ length: 60 * 180 }).reduce<Bot>(
    (bot) => (moves[Number(bot.game.status !== 'playing')] as Move)(bot, route),
    { game: createGame(level, 0), hold: 0, held: false, dir: 1 },
  ).game

export const finishes = (level: Level, waypoints: readonly Point[]): boolean =>
  [30, 6].some((ahead) => runRoute(level, { ahead, waypoints }).status === 'escaped')

interface Hold {
  x: number
  y: number
  w: number
  approach?: number | undefined
}

interface Climber {
  game: Game
  base: number
}

interface Holds {
  rungs: readonly Hold[]
  top: Hold
}

const climbStep = (climber: Climber, holds: Holds, tick: number): Climber => {
  const { player } = climber.game
  const grounded = Number(player.grounded)
  const base = (player.y + player.h) * grounded + climber.base * (1 - grounded)
  const next = holds.rungs.find((hold) => hold.y < base - 5) ?? holds.top
  const middle = player.x + player.w / 2
  const approach = next.approach ?? middle
  const ready = Math.abs(middle - approach) < 5
  const target = [next.x + next.w / 2, approach][Number(player.grounded && !ready)] as number
  const dx = target - middle
  const want = Math.max(-230, Math.min(230, dx * 8))
  const right = (player.grounded && dx > 3) || (!player.grounded && player.vx < want - 15)
  const left = (player.grounded && dx < -3) || (!player.grounded && player.vx > want + 15)
  const jump = (player.grounded && ready && tick % 2 === 0) || (!player.grounded && player.vy < 0)
  return { game: stepGame(climber.game, { ...idle, right, left, jump }, 1 / 60), base }
}

export const climbOut = (level: Level, shaft: Point): Game => {
  const lip = shaft.x - 45
  const rungs = level.platforms
    .filter((item) => item.h < 20 && item.x >= lip && item.x < lip + 90)
    .filter((item) => item.y > shaft.y && item.y < shaft.y + band)
    .sort((one, two) => two.y - one.y)
    .map((item) => ({ ...item, approach: [lip + 26, lip + 64][Number(item.x === lip)] }))
  const top: Hold = { x: lip + 110, y: shaft.y, w: 30 }
  const start: Level = {
    ...level,
    spawn: { x: lip + 40, y: shaft.y + band - 30 },
    enemies: [],
    eyes: [],
    spiders: [],
  }
  return Array.from({ length: 60 * 40 }).reduce<Climber>(
    (climber, _, tick) => climbStep(climber, { rungs, top }, tick),
    { game: createGame(start, 0), base: shaft.y + band },
  ).game
}

export const settle = (level: Level): Game =>
  Array.from({ length: 30 }).reduce<Game>(
    (current) => stepGame(current, idle, 1 / 60),
    createGame(level, 0),
  )
