import {
  chasmChunk,
  climbChunk,
  descendChunk,
  eyeChunk,
  gauntletChunk,
  hunterChunk,
  ledgeChunk,
  mossChunk,
  pitChunk,
  runChunk,
  stonesChunk,
  level,
  type Cursor,
  type Piece,
  type Roll,
} from './chunks'
import { cavern } from './cavern'
import { runOperation as runCavern, type ChunkKind } from './contracts/cavern/cavern.generated'
import { faultOf, type Judged } from './faults'
import { mix, unit } from './random'
import {
  bridgeChunk,
  cacheChunk,
  darkChunk,
  denChunk,
  hallChunk,
  lockChunk,
  lureChunk,
} from './room-chunks'
import { crumbleChunk, shaftChunk, towerChunk, wellChunk } from './wall-chunks'
import type { Key, Level, LockSpot, Platform } from './types'

export type { ChunkKind } from './contracts/cavern/cavern.generated'

const height = 1300

const bounds = (width: number, depth: number): readonly Platform[] => [
  { x: 0, y: 0, w: width, h: 30, mat: 'stone' },
  { x: 0, y: 0, w: 30, h: depth, mat: 'stone' },
  { x: width - 30, y: 0, w: 30, h: depth, mat: 'stone' },
]
const start: Cursor = { x: 330, y: 600 }

const builders: Readonly<Record<ChunkKind, (cursor: Cursor, roll: Roll) => Piece>> = {
  run: runChunk,
  pit: pitChunk,
  stones: stonesChunk,
  moss: mossChunk,
  gauntlet: gauntletChunk,
  hunter: hunterChunk,
  eye: eyeChunk,
  descend: descendChunk,
  climb: climbChunk,
  chasm: chasmChunk,
  ledge: ledgeChunk,
  shaft: shaftChunk,
  tower: towerChunk,
  well: wellChunk,
  crumble: crumbleChunk,
  cache: cacheChunk,
  den: denChunk,
  bridge: bridgeChunk,
  lure: lureChunk,
  lock: lockChunk,
  hall: hallChunk,
  dark: darkChunk,
}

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

const countOf = (depth: number): Judged<number> => {
  const result = runCavern(cavern, 'count_chunks', { depth })
  return result.ok
    ? { value: result.value.chunks, faults: [] }
    : { value: 0, faults: [faultOf('count_chunks', result.failures)] }
}

export const chunkCount = (depth: number): number => countOf(depth).value

const adjectives = ['HOLLOW', 'WEEPING', 'SUNKEN', 'QUIET', 'BLIND', 'DRIPPING', 'BROKEN', 'DEEP']
const nouns = ['VAULT', 'THROAT', 'GALLERY', 'WELL', 'NAVE', 'WARREN', 'CHAMBER', 'RIFT']

const pickWord = (words: readonly string[], seed: number, salt: number): string =>
  words[Math.floor(unit(seed, salt) * words.length)] as string

const finale = (
  cursor: Cursor,
  seed: number,
): readonly [readonly Platform[], Level['exit'], number] => {
  const y = level(cursor.y + unit(seed, 99) * 80 - 40)
  const ledge: Platform = { x: cursor.x, y, w: 260, h: height - y, mat: 'stone' }
  return [[ledge], { x: cursor.x + 170, y: y - 85, w: 44, h: 85 }, cursor.x + 260 + 30]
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

interface Placed {
  kind: ChunkKind
  depth: number
  index: number
  cursor: Cursor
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
  })
  return result.ok ? [] : [faultOf('check_chunk', result.failures)]
}

const locksOf = (pieces: readonly Piece[]): readonly LockSpot[] =>
  pieces.reduce<{ locks: readonly LockSpot[]; chimes: number }>(
    (state, item) => ({
      locks: [
        ...state.locks,
        ...item.locks.map((lock) => ({
          ...lock,
          bells: lock.bells.map((bell) => bell + state.chimes),
          order: lock.order.map((bell) => bell + state.chimes),
        })),
      ],
      chimes: state.chimes + item.chimes.length,
    }),
    { locks: [], chimes: 0 },
  ).locks

interface Built {
  pieces: readonly Piece[]
  cursor: Cursor
  faults: readonly string[]
}

export const generateLevel = (seed: number, depth: number): Level => {
  const levelSeed = mix(seed, depth)
  const hard = Math.min(1, depth / 5)
  const count = countOf(depth)
  const key = keyOf(levelSeed, depth)
  const { pieces, cursor, faults } = Array.from({ length: count.value }).reduce<Built>(
    (built, _, index) => {
      const roll: Roll = { seed: mix(levelSeed, index + 1), hard, height }
      const kind = kindOf(levelSeed, depth, { index, count: count.value })
      const next = builders[kind.value](built.cursor, roll)
      const checked = checkPiece(next, { kind: kind.value, depth, index, cursor: built.cursor })
      return {
        pieces: [...built.pieces, next],
        cursor: next.end,
        faults: [...built.faults, ...kind.faults, ...checked],
      }
    },
    { pieces: [], cursor: start, faults: [...count.faults, ...key.faults] },
  )
  const [ledge, exit, width] = finale(cursor, levelSeed)
  return {
    name: `DEPTH ${depth} · THE ${pickWord(adjectives, levelSeed, 1)} ${pickWord(nouns, levelSeed, 2)}`,
    width,
    height,
    spawn: { x: 80, y: start.y - 30 },
    platforms: [
      ...bounds(width, height),
      { x: 30, y: start.y, w: start.x - 30, h: height - start.y, mat: 'stone' },
      ...pieces.flatMap((item) => item.platforms),
      ...ledge,
    ],
    chimes: pieces.flatMap((item) => item.chimes),
    enemies: pieces.flatMap((item) => item.enemies),
    eyes: pieces.flatMap((item) => item.eyes),
    spiders: pieces.flatMap((item) => item.spiders),
    stones: pieces.flatMap((item) => item.stones),
    locks: locksOf(pieces),
    halls: pieces.flatMap((item) => item.halls),
    darks: pieces.flatMap((item) => item.darks),
    key: key.value,
    exit,
    faults,
  }
}
