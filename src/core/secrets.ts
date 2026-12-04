import { cavern } from './cavern'
import { runOperation } from './contracts/cavern/cavern.generated'
import { revealAfter } from './acts'
import { faultOf, violationsOf } from './faults'
import { overlaps } from './geometry'
import { touchedByWave } from './hunters'
import { bodiesOf } from './ledges'
import type {
  Box,
  Storm,
  Game,
  GameEvent,
  Level,
  Pending,
  Platform,
  Sound,
  Stone,
  Stroke,
  Wall,
} from './types'

const stoneSize = 14

export const createWalls = (level: Level): readonly Wall[] =>
  level.platforms
    .filter((platform) => platform.mat === 'hollow')
    .map((platform) => ({ platform, state: 'whole', timer: 0, hit: false }))

export const createStorms = (level: Level): readonly Storm[] =>
  level.storms.map((spot) => ({ ...spot, state: 'lying', since: 0, revealed: 0 }))

export const createStones = (level: Level): readonly Stone[] =>
  level.stones.map((spot) => ({ ...spot, found: false, revealed: 0, since: 0 }))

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
    const breaks = result.ok && result.output === 'breaks' && wall.state === 'whole'
    const pending: readonly Pending[] = breaks
      ? [{ kind: 'break', at: reach.at(wall.platform), wall: index }]
      : []
    return [...faults, ...pending]
  })

export const hitWall = (game: Game, index: number): Game => ({
  ...game,
  walls: game.walls.map((item, at) =>
    at === index && item.state === 'whole' ? { ...item, hit: true } : item,
  ),
})

const marksOf = (wall: Wall, step: { struck: boolean; shattered: boolean }) => {
  const { x, y, w, h } = wall.platform
  return [
    ...(step.struck ? [{ kind: 'struck', x, y, w, h } as const] : []),
    ...(step.shattered ? [{ kind: 'opened', x, y, w, h } as const] : []),
  ]
}

const stepWall = (wall: Wall, dt: number) => {
  const result = runOperation(cavern, 'shatter_wall', {
    state: wall.state,
    hit: wall.hit,
    timer: wall.timer,
    dt,
  })
  if (!result.ok) {
    return {
      wall: { ...wall, hit: false },
      events: violationsOf([faultOf('shatter_wall', result.failures)]),
    }
  }
  const step = result.value
  return {
    wall: { ...wall, state: step.state, timer: step.timer, hit: false },
    events: marksOf(wall, step),
    wipes: step.wipes_ink,
  }
}

const onWall = (stroke: Stroke, platform: Platform): boolean => {
  const middle = { x: (stroke.x1 + stroke.x2) / 2, y: (stroke.y1 + stroke.y2) / 2 }
  return (
    stroke.mat === 'hollow' &&
    middle.x >= platform.x - 2 &&
    middle.x <= platform.x + platform.w + 2 &&
    middle.y >= platform.y - 2 &&
    middle.y <= platform.y + platform.h + 2
  )
}

export const wipeInk = (
  strokes: readonly Stroke[],
  walls: readonly Platform[],
): readonly Stroke[] =>
  strokes.filter((stroke) => walls.every((platform) => !onWall(stroke, platform)))

export const stepWalls = (game: Game, dt: number): Game => {
  const steps = game.walls.map((wall) => stepWall(wall, dt))
  const wiped = steps.filter((step) => step.wipes === true).map((step) => step.wall.platform)
  const gone = new Set(
    steps.filter((step) => step.wall.state === 'open').map((step) => step.wall.platform),
  )
  return {
    ...game,
    level: {
      ...game.level,
      platforms: game.level.platforms.filter((platform) => !gone.has(platform)),
    },
    walls: steps.map((step) => step.wall),
    strokes: wipeInk(game.strokes, wiped),
    events: [...game.events, ...steps.flatMap((step) => step.events)],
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
      ...(found && !stone.found
        ? [{ kind: 'found', x: stone.x, y: stone.y, found: 0, total: 0 } as const]
        : []),
      ...violationsOf([...faults, ...shown.faults]),
    ],
  }
}

export const stepStones = (game: Game, dt: number): Game => {
  const steps = game.stones.map((stone) => stepStone(game, stone, dt))
  const stones = steps.map((step) => step.stone)
  const count = { found: stones.filter((stone) => stone.found).length, total: stones.length }
  return {
    ...game,
    stones,
    events: [
      ...game.events,
      ...steps.flatMap((step) =>
        step.events.map((event) => (event.kind === 'found' ? { ...event, ...count } : event)),
      ),
    ],
  }
}
