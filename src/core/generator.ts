import { builders, nameOf } from './builders'
import type { Cursor, Piece, Roll } from './chunks'
import { cavern } from './cavern'
import { promises } from './cavern.promises'
import {
  runOperation as runCavern,
  type ChunkKind,
  type MazeCheck,
  type MazeSize,
} from './contracts/cavern/cavern.generated'
import { faultOf, type Judged } from './faults'
import { planMaze, rewardsOf, stepsFrom, sweepFor, turnsOf, type Maze, type Rewards } from './maze'
import { layOut, type Layout, type Room } from './maze-level'
import { band, floorY, stairsTo, wall } from './maze-parts'
import { mix, unit } from './random'
import { downFinale, rightFinale, upFinale, type Finale } from './shape-chunks'
import { dress, type Theme } from './themes'
import type { Key, Level, Platform, Point } from './types'

export type { ChunkKind } from './contracts/cavern/cavern.generated'

const bounds = (width: number, depth: number): readonly Platform[] => [
  { x: 0, y: 0, w: width, h: wall, mat: 'stone' },
  { x: 0, y: 0, w: wall, h: depth, mat: 'stone' },
  { x: width - wall, y: 0, w: wall, h: depth, mat: 'stone' },
]
const origin: Cursor = { x: 0, y: floorY }

const finales = { right: rightFinale, up: upFinale, down: downFinale } as const

const kindOf = (
  seed: number,
  depth: number,
  place: { index: number; count: number },
): Judged<ChunkKind> => {
  const { index, count } = place
  const result = runCavern(cavern, 'choose_chunk', {
    depth,
    count,
    index,
    pick: unit(seed, index * 31 + 5),
  })
  return result.ok
    ? { value: result.value.kind, faults: [] }
    : { value: 'run', faults: [faultOf('choose_chunk', result.failures)] }
}

export const chunkKind = (seed: number, depth: number, index: number): ChunkKind =>
  kindOf(seed, depth, { index, count: countOf(depth).value }).value

const branchOf = (seed: number, depth: number, cell: number): Judged<ChunkKind> => {
  const result = runCavern(cavern, 'choose_branch', { depth, pick: unit(seed, cell * 37 + 11) })
  return result.ok
    ? { value: result.value.kind, faults: [] }
    : { value: 'run', faults: [faultOf('choose_branch', result.failures)] }
}

export const branchKind = (seed: number, depth: number, cell: number): ChunkKind =>
  branchOf(seed, depth, cell).value

const countOf = (depth: number): Judged<number> => {
  const result = runCavern(cavern, 'count_chunks', { depth })
  return result.ok
    ? { value: result.value.chunks, faults: [] }
    : { value: 0, faults: [faultOf('count_chunks', result.failures)] }
}

export const chunkCount = (depth: number): number => countOf(depth).value

const sizeOf = (depth: number): Judged<MazeSize> => {
  const result = runCavern(cavern, 'size_maze', { depth })
  return result.ok
    ? { value: result.value, faults: [] }
    : { value: { columns: 4, rows: 2, loops: 0 }, faults: [faultOf('size_maze', result.failures)] }
}

export const mazeSize = (depth: number): MazeSize => sizeOf(depth).value

const themeOf = (depth: number): Judged<Theme> => {
  const result = runCavern(cavern, 'theme_of_depth', { depth })
  return result.ok
    ? { value: result.value.theme, faults: [] }
    : { value: 'stone', faults: [faultOf('theme_of_depth', result.failures)] }
}

const keyOf = (seed: number, depth: number): Judged<Key> => {
  const result = runCavern(cavern, 'key_of_depth', { depth, pick: unit(seed, 7) })
  return result.ok
    ? { value: result.value, faults: [] }
    : { value: { root: 0, mode: 'minor' }, faults: [faultOf('key_of_depth', result.failures)] }
}

export const keyFor = (seed: number, depth: number): Key => keyOf(seed, depth).value

interface Measure {
  gaps: readonly number[]
  rises: readonly number[]
  spans: readonly number[]
}

const measureOf = (cursor: Cursor, path: readonly Platform[]): Measure =>
  path.reduce<Measure & { at: Cursor }>(
    (state, step) => ({
      gaps: [...state.gaps, step.x - state.at.x],
      rises: [...state.rises, state.at.y - step.y],
      spans: [...state.spans, step.w],
      at: { x: step.x + step.w, y: step.y },
    }),
    { gaps: [], rises: [], spans: [], at: cursor },
  )

export const checkExit = (
  ending: Finale,
  cursor: Cursor,
  direction: keyof typeof finales,
): readonly string[] => {
  const { gaps, rises, spans } = measureOf(cursor, ending.path)
  const result = runCavern(cavern, 'check_exit', {
    direction,
    gaps: [...gaps],
    rises: [...rises],
    spans: [...spans],
  })
  return result.ok ? [] : [faultOf('check_exit', result.failures)]
}

const finale = (cursor: Cursor, seed: number, depth: number): Judged<Finale> => {
  const roll: Roll = { seed: mix(seed, 99), hard: Math.min(1, depth / 5), height: band }
  const result = runCavern(cavern, 'choose_exit', { depth, pick: unit(seed, 98) })
  const way = result.ok ? result.value.direction : 'right'
  const value = finales[way](cursor, roll)
  return {
    value,
    faults: [
      ...(result.ok ? [] : [faultOf('choose_exit', result.failures)]),
      ...checkExit(value, cursor, way),
    ],
  }
}

interface Placed {
  kind: ChunkKind
  depth: number
  index: number
  cursor: Cursor
  theme: Theme
  grown: number
}

export const checkPiece = (piece: Piece, placed: Placed): readonly string[] => {
  const { gaps, rises, spans } = measureOf(placed.cursor, piece.path)
  const result = runCavern(cavern, 'check_chunk', {
    kind: piece.became ?? placed.kind,
    depth: placed.depth,
    index: placed.index,
    gaps: [...gaps],
    rises: [...rises],
    spans: [...spans],
    hunters: piece.enemies.length,
    eyes: piece.eyes.length,
    nests: piece.eyes.filter((eye) => eye.nest === true).length,
    spiders: piece.spiders.length,
    chimes: piece.chimes.length,
    stones: piece.stones.length,
    walls: piece.walls.length,
    theme: placed.theme,
    stone_floors: piece.path.filter((platform) => platform.mat === 'stone').length,
    crystals: piece.platforms.filter((platform) => platform.mat === 'crystal').length,
    grown: placed.grown,
  })
  return result.ok ? [] : [faultOf('check_chunk', result.failures)]
}

export const checkMaze = (input: MazeCheck): readonly string[] => {
  const result = runCavern(cavern, 'check_maze', input)
  return result.ok ? [] : [faultOf('check_maze', result.failures)]
}

interface Context {
  seed: number
  depth: number
  theme: Theme
  maze: Maze
  steps: readonly number[]
}

interface Built extends Judged<Room> {
  rises: readonly number[]
}

const kindAt = (context: Context, cell: number): Judged<ChunkKind> => {
  const { seed, depth, maze } = context
  const index = maze.route.indexOf(cell)
  return index === -1
    ? branchOf(seed, depth, cell)
    : kindOf(seed, depth, { index, count: maze.route.length })
}

const ending = (context: Context, next: Piece, sweep: Room['sweep']): Built => {
  const done = finale(next.end, context.seed, context.depth)
  const last = done.value.path.at(-1) as Platform
  const piece = { ...next, platforms: [...next.platforms, ...done.value.platforms] }
  const value = {
    piece,
    width: done.value.width - wall,
    endY: last.y,
    sweep,
    exit: done.value.exit,
  }
  return { value, rises: [], faults: done.faults }
}

const roomOf = (context: Context, cell: number): Built => {
  const { seed, depth, theme, maze } = context
  const kind = kindAt(context, cell)
  const roll: Roll = { seed: mix(seed, cell + 1), hard: Math.min(1, depth / 5), height: band }
  const raw = builders[kind.value](origin, roll)
  const calm = (promises.calmKinds as readonly string[]).includes(raw.became ?? kind.value)
  const next = dress(raw, theme, calm)
  const checked = checkPiece(next, {
    kind: kind.value,
    depth,
    index: cell,
    cursor: origin,
    theme,
    grown: next.path.filter((platform, at) => platform.mat !== raw.path[at]?.mat).length,
  })
  const sweep = sweepFor(maze, context.steps, cell)
  const faults = [...kind.faults, ...checked]
  if (cell === maze.route.at(-1)) {
    const built = ending(context, next, sweep)
    return { ...built, faults: [...faults, ...built.faults] }
  }
  const stairs = stairsTo(next.end, floorY)
  const piece = { ...next, platforms: [...next.platforms, ...stairs.platforms] }
  return { value: { piece, width: stairs.end.x, endY: floorY, sweep }, rises: stairs.rises, faults }
}

interface Survey {
  maze: Maze
  layout: Layout
  steps: readonly number[]
  rewards: Rewards
  built: readonly Built[]
}

const surveyOf = (survey: Survey, count: number, planned: number): MazeCheck => {
  const { maze, steps, rewards, built, layout } = survey
  return {
    chunks: count,
    route: maze.route.length,
    rows: maze.rows,
    ...turnsOf(maze),
    cells: steps.length,
    reached: steps.filter((step) => Number.isFinite(step)).length,
    links: maze.links.length,
    loops: maze.loops,
    planned,
    dead_ends: rewards.ends.length,
    stones: rewards.hidden.length,
    storms: rewards.storms.length,
    storm_steps: rewards.storms.length * rewards.farthest,
    farthest_steps: rewards.farthest,
    stair_rises: built.flatMap((room) => room.rises),
    rung_rises: [...layout.rungRises],
    holes: [...layout.holes],
  }
}

export interface Cavern {
  level: Level
  waypoints: readonly Point[]
}

export const buildCavern = (seed: number, depth: number): Cavern => {
  const levelSeed = mix(seed, depth)
  const count = countOf(depth)
  const size = sizeOf(depth)
  const key = keyOf(levelSeed, depth)
  const theme = themeOf(depth)
  const maze = planMaze({ ...size.value, chunks: count.value, seed: levelSeed })
  const steps = stepsFrom(maze, 0)
  const context = { seed: levelSeed, depth, theme: theme.value, maze, steps }
  const built = steps.map((_, cell) => roomOf(context, cell))
  const layout = layOut(
    maze,
    built.map((room) => room.value),
  )
  const { pieces } = layout
  const rewards = rewardsOf(maze, steps)
  const checked = checkMaze(
    surveyOf({ maze, layout, steps, rewards, built }, count.value, size.value.loops),
  )
  const level: Level = {
    name: nameOf(depth, theme.value, levelSeed),
    width: layout.width,
    height: layout.height,
    spawn: { x: wall * 2, y: floorY - 30 },
    platforms: [
      ...bounds(layout.width, layout.height),
      ...layout.platforms,
      ...pieces.flatMap((item) => item.platforms),
    ],
    chimes: pieces.flatMap((item) => item.chimes),
    enemies: pieces.flatMap((item) => item.enemies),
    eyes: pieces.flatMap((item) => item.eyes),
    spiders: pieces.flatMap((item) => item.spiders),
    stones: [...pieces.flatMap((item) => item.stones), ...rewards.hidden.map(layout.itemAt)],
    storms: rewards.storms.map(layout.itemAt),
    halls: pieces.flatMap((item) => item.halls),
    darks: pieces.flatMap((item) => item.darks),
    theme: theme.value,
    key: key.value,
    exit: layout.exit,
    faults: [
      ...[count, size, key, theme].flatMap((judged) => judged.faults),
      ...built.flatMap((room) => room.faults),
      ...checked,
    ],
  }
  return { level, waypoints: layout.waypoints }
}

export const generateLevel = (seed: number, depth: number): Level => buildCavern(seed, depth).level
