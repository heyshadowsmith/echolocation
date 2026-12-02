import { cavern } from './cavern'
import { runOperation } from './contracts/cavern/cavern.generated'
import { revealAfter } from './acts'
import { faultOf, violationsOf } from './faults'
import { overlaps } from './geometry'
import { touchedByWave } from './hunters'
import { bodiesOf } from './ledges'
import type { Box, Game, GameEvent, Level, Pending, Platform, Sound, Stone, Wall } from './types'

const stoneSize = 14

export const createWalls = (level: Level): readonly Wall[] =>
  level.platforms
    .filter((platform) => platform.mat === 'hollow')
    .map((platform) => ({ platform, open: false }))

export const createStones = (level: Level): readonly Stone[] =>
  level.stones.map((spot) => ({ ...spot, found: false, revealed: 0 }))

const gapTo = (box: Box, point: { x: number; y: number }): number =>
  Math.hypot(
    Math.max(box.x - point.x, 0, point.x - (box.x + box.w)),
    Math.max(box.y - point.y, 0, point.y - (box.y + box.h)),
  )

export const wallBreaks = (
  game: Game,
  sound: Sound,
  reach: { radius: number; at: (wall: Platform) => number },
): readonly (Pending | GameEvent)[] =>
  game.walls.flatMap<Pending | GameEvent>((wall, index) => {
    const result = runOperation(cavern, 'break_wall', {
      verb: sound.verb,
      radius: reach.radius,
      distance: gapTo(wall.platform, sound),
    })
    const faults: readonly (Pending | GameEvent)[] = result.ok
      ? []
      : violationsOf([faultOf('break_wall', result.failures)])
    const breaks = result.ok && result.output === 'breaks' && !wall.open
    const pending: readonly Pending[] = breaks
      ? [{ kind: 'break', at: reach.at(wall.platform), wall: index }]
      : []
    return [...faults, ...pending]
  })

export const withoutPlatform = (game: Game, platform: Platform): Game => ({
  ...game,
  level: { ...game.level, platforms: game.level.platforms.filter((item) => item !== platform) },
})

export const openWall = (game: Game, index: number): Game => {
  const wall = game.walls[index]
  if (wall === undefined || wall.open) return game
  const { x, y, h } = wall.platform
  const event: GameEvent = { kind: 'opened', x, y, h }
  return {
    ...withoutPlatform(game, wall.platform),
    walls: game.walls.map((item, at) => (at === index ? { ...item, open: true } : item)),
    events: [...game.events, event],
  }
}

const touching = (game: Game, stone: Stone): boolean =>
  bodiesOf(game).some((body) =>
    overlaps(body, {
      x: stone.x - stoneSize / 2,
      y: stone.y - stoneSize / 2,
      w: stoneSize,
      h: stoneSize,
    }),
  )

const stepStone = (game: Game, stone: Stone, dt: number) => {
  const result = runOperation(cavern, 'touch_stone', {
    found: stone.found,
    touching: touching(game, stone),
    alive: true,
  })
  const shown = revealAfter(touchedByWave(stone, game.waves, game.time, dt), stone.revealed, dt)
  const found = result.ok ? result.output === 'found' : stone.found
  const faults = result.ok ? [] : [faultOf('touch_stone', result.failures)]
  return {
    stone: { ...stone, found, revealed: shown.value },
    events: [
      ...(found && !stone.found ? [{ kind: 'found', x: stone.x, y: stone.y } as const] : []),
      ...violationsOf([...faults, ...shown.faults]),
    ],
  }
}

export const stepStones = (game: Game, dt: number): Game => {
  const steps = game.stones.map((stone) => stepStone(game, stone, dt))
  return {
    ...game,
    stones: steps.map((step) => step.stone),
    events: [...game.events, ...steps.flatMap((step) => step.events)],
  }
}
