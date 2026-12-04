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
  type Cursor,
  type Piece,
  type Roll,
} from './chunks'
import { cavern } from './cavern'
import { promises } from './cavern.promises'
import { runOperation as runCavern, type ChunkKind } from './contracts/cavern/cavern.generated'
import { faultOf, type Judged } from './faults'
import { mix, unit } from './random'
import { bridgeChunk, cacheChunk, darkChunk, denChunk, hallChunk, lureChunk } from './room-chunks'
import {
  cathedralChunk,
  detourChunk,
  downFinale,
  forkChunk,
  galleryChunk,
  rightFinale,
  upFinale,
  type Finale,
} from './shape-chunks'
import { dress, type Theme } from './themes'
import { crumbleChunk, shaftChunk, towerChunk, wellChunk } from './wall-chunks'
import type { Key, Level, Platform } from './types'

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
  hall: hallChunk,
  dark: darkChunk,
  fork: forkChunk,
  detour: detourChunk,
  cathedral: cathedralChunk,
  gallery: galleryChunk,
}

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

const countOf = (depth: number): Judged<number> => {
  const result = runCavern(cavern, 'count_chunks', { depth })
  return result.ok
    ? { value: result.value.chunks, faults: [] }
    : { value: 0, faults: [faultOf('count_chunks', result.failures)] }
}

export const chunkCount = (depth: number): number => countOf(depth).value

const adjectives: Readonly<Record<Theme, readonly string[]>> = {
  stone: ['HOLLOW', 'WEEPING', 'SUNKEN', 'QUIET', 'BLIND', 'DRIPPING', 'BROKEN', 'DEEP'],
  overgrown: ['OVERGROWN', 'TANGLED', 'MOSSY', 'ROOTED'],
  crystal: ['CRYSTAL', 'GLITTERING', 'SHARD', 'GLASS'],
}
const nouns = ['VAULT', 'THROAT', 'GALLERY', 'WELL', 'NAVE', 'WARREN', 'CHAMBER', 'RIFT']

const pickWord = (words: readonly string[], seed: number, salt: number): string =>
  words[Math.floor(unit(seed, salt) * words.length)] as string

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
  const roll: Roll = { seed: mix(seed, 99), hard: Math.min(1, depth / 5), height }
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
  const theme = themeOf(depth)
  const { pieces, cursor, faults } = Array.from({ length: count.value }).reduce<Built>(
    (built, _, index) => {
      const roll: Roll = { seed: mix(levelSeed, index + 1), hard, height }
      const kind = kindOf(levelSeed, depth, { index, count: count.value })
      const raw = builders[kind.value](built.cursor, roll)
      const calm = (promises.calmKinds as readonly string[]).includes(raw.became ?? kind.value)
      const next = dress(raw, theme.value, calm)
      const checked = checkPiece(next, {
        kind: kind.value,
        depth,
        index,
        cursor: built.cursor,
        theme: theme.value,
        grown: next.path.filter((platform, at) => platform.mat !== raw.path[at]?.mat).length,
      })
      return {
        pieces: [...built.pieces, next],
        cursor: next.end,
        faults: [...built.faults, ...kind.faults, ...checked],
      }
    },
    { pieces: [], cursor: start, faults: [...count.faults, ...key.faults, ...theme.faults] },
  )
  const ending = finale(cursor, levelSeed, depth)
  const { exit, width } = ending.value
  return {
    name: `DEPTH ${depth} · THE ${pickWord(adjectives[theme.value], levelSeed, 1)} ${pickWord(nouns, levelSeed, 2)}`,
    width,
    height,
    spawn: { x: 80, y: start.y - 30 },
    platforms: [
      ...bounds(width, height),
      { x: 30, y: start.y, w: start.x - 30, h: height - start.y, mat: 'stone' },
      ...pieces.flatMap((item) => item.platforms),
      ...ending.value.platforms,
    ],
    chimes: pieces.flatMap((item) => item.chimes),
    enemies: pieces.flatMap((item) => item.enemies),
    eyes: pieces.flatMap((item) => item.eyes),
    spiders: pieces.flatMap((item) => item.spiders),
    stones: pieces.flatMap((item) => item.stones),
    flares: [],
    halls: pieces.flatMap((item) => item.halls),
    darks: pieces.flatMap((item) => item.darks),
    theme: theme.value,
    key: key.value,
    exit,
    faults: [...faults, ...ending.faults],
  }
}
