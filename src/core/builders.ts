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
} from './chunks'
import { unit } from './random'
import { bridgeChunk, cacheChunk, darkChunk, denChunk, hallChunk, lureChunk } from './room-chunks'
import { cathedralChunk, detourChunk, forkChunk, galleryChunk } from './shape-chunks'
import type { Theme } from './themes'
import { crumbleChunk, shaftChunk, towerChunk, wellChunk } from './wall-chunks'

export const builders = {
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
} as const

const adjectives: Readonly<Record<Theme, readonly string[]>> = {
  stone: ['HOLLOW', 'WEEPING', 'SUNKEN', 'QUIET', 'BLIND', 'DRIPPING', 'BROKEN', 'DEEP'],
  overgrown: ['OVERGROWN', 'TANGLED', 'MOSSY', 'ROOTED'],
  crystal: ['CRYSTAL', 'GLITTERING', 'SHARD', 'GLASS'],
}
const nouns = ['VAULT', 'THROAT', 'GALLERY', 'WELL', 'NAVE', 'WARREN', 'CHAMBER', 'RIFT']

const pickWord = (words: readonly string[], seed: number, salt: number): string =>
  words[Math.floor(unit(seed, salt) * words.length)] as string

export const nameOf = (depth: number, theme: Theme, seed: number): string =>
  `DEPTH ${depth} · THE ${pickWord(adjectives[theme], seed, 1)} ${pickWord(nouns, seed, 2)}`
