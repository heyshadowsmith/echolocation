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
import { mix, unit } from './random'
import { crumbleChunk, shaftChunk, towerChunk, wellChunk } from './wall-chunks'
import type { Key, Level, ModeName, Platform } from './types'

export type ChunkKind =
  | 'run'
  | 'pit'
  | 'stones'
  | 'moss'
  | 'gauntlet'
  | 'hunter'
  | 'eye'
  | 'descend'
  | 'climb'
  | 'chasm'
  | 'ledge'
  | 'shaft'
  | 'tower'
  | 'well'
  | 'crumble'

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
}

const weightsFor = (depth: number, index: number): readonly (readonly [ChunkKind, number])[] => {
  const hard = Math.min(1, depth / 5)
  return [
    ['run', 3],
    ['pit', 3],
    ['stones', 2 + hard * 2],
    ['moss', 1.5],
    ['gauntlet', depth >= 2 ? 1 + hard : 0],
    ['hunter', depth >= 2 && index > 0 ? 1 + depth * 0.3 : 0],
    ['eye', index > 0 ? 1.4 : 0],
    ['descend', 2.4],
    ['climb', 1.2],
    ['chasm', index > 0 ? 1.2 : 0],
    ['ledge', index > 0 ? 1.2 : 0],
    ['shaft', index > 0 ? 1 : 0],
    ['tower', depth >= 3 && index > 0 ? 0.8 : 0],
    ['well', depth >= 2 && index > 0 ? 0.8 : 0],
    ['crumble', depth >= 2 ? 1 : 0],
  ]
}

export const chunkKind = (seed: number, depth: number, index: number): ChunkKind => {
  const weights = weightsFor(depth, index)
  const total = weights.reduce((sum, [, weight]) => sum + weight, 0)
  const target = unit(seed, index * 31 + 5) * total
  const sums = weights.map((_, at) =>
    weights.slice(0, at + 1).reduce((sum, [, weight]) => sum + weight, 0),
  )
  const chosen = weights[sums.findIndex((sum) => target < sum)] as readonly [ChunkKind, number]
  return chosen[0]
}

export const chunkCount = (depth: number): number => Math.min(12, 4 + depth)

const adjectives = ['HOLLOW', 'WEEPING', 'SUNKEN', 'QUIET', 'BLIND', 'DRIPPING', 'BROKEN', 'DEEP']
const nouns = ['VAULT', 'THROAT', 'GALLERY', 'WELL', 'NAVE', 'WARREN', 'CHAMBER', 'RIFT']

const pickWord = (words: readonly string[], seed: number, salt: number): string =>
  words[Math.floor(unit(seed, salt) * words.length)] as string

const hintFor = (pieces: readonly Piece[]): string => {
  if (pieces.some((item) => item.enemies.length > 0))
    return 'Something listens here. Keep to the moss.'
  if (pieces.some((item) => item.eyes.some((eye) => eye.nest === true)))
    return 'A heavy eye rolls here. Something moves inside it.'
  if (pieces.some((item) => item.eyes.length > 0)) return 'Something rolls in the dark. Jump it.'
  if (pieces.some((item) => item.chimes.length > 0)) return 'A chime hangs in the dark. Wake it.'
  return 'Listen, then leap.'
}

const finale = (
  cursor: Cursor,
  seed: number,
): readonly [readonly Platform[], Level['exit'], number] => {
  const y = level(cursor.y + unit(seed, 99) * 80 - 40)
  const ledge: Platform = { x: cursor.x, y, w: 260, h: height - y, mat: 'stone' }
  return [[ledge], { x: cursor.x + 170, y: y - 85, w: 44, h: 85 }, cursor.x + 260 + 30]
}

const descentModes: readonly ModeName[] = ['minor', 'dorian', 'phrygian']

export const keyFor = (seed: number, depth: number): Key => ({
  root: ((-depth % 12) + 12) % 12,
  mode: descentModes[Math.floor(unit(seed, 7) * descentModes.length)] as ModeName,
})

interface Built {
  pieces: readonly Piece[]
  cursor: Cursor
}

export const generateLevel = (seed: number, depth: number): Level => {
  const levelSeed = mix(seed, depth)
  const hard = Math.min(1, depth / 5)
  const { pieces, cursor } = Array.from({ length: chunkCount(depth) }).reduce<Built>(
    (built, _, index) => {
      const roll: Roll = { seed: mix(levelSeed, index + 1), hard, height }
      const next = builders[chunkKind(levelSeed, depth, index)](built.cursor, roll)
      return { pieces: [...built.pieces, next], cursor: next.end }
    },
    { pieces: [], cursor: start },
  )
  const [ledge, exit, width] = finale(cursor, levelSeed)
  return {
    name: `DEPTH ${depth} · THE ${pickWord(adjectives, levelSeed, 1)} ${pickWord(nouns, levelSeed, 2)}`,
    hint: hintFor(pieces),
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
    key: keyFor(levelSeed, depth),
    exit,
  }
}
