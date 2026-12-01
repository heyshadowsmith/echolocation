import type { ModeName } from './types'

const tempo = 72
export const grid = 60 / tempo / 8
export const tonic = 130.81

export const modes: Readonly<Record<ModeName, readonly number[]>> = {
  minor: [0, 3, 5, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  wholetone: [0, 2, 4, 6, 8, 10],
}

export const progressions: Readonly<Record<ModeName, readonly number[]>> = {
  minor: [0, 3, 1, 4],
  dorian: [0, 6, 3, 4],
  phrygian: [0, 1, 6, 5],
  lydian: [0, 1, 5, 1],
  wholetone: [0, 1, 2, 1],
}

export const echoLimit = 8
