import {
  descendChunk,
  ground,
  highest,
  level,
  piece,
  spikes,
  type Cursor,
  type Piece,
  type Roll,
} from './chunks'
import { between } from './random'
import type { Platform } from './types'

interface Climb {
  rise: number
  floor: 'stone' | 'spikes'
}

const pillarWidth = 30

const climb = (cursor: Cursor, roll: Roll, shape: Climb): Piece => {
  if (cursor.y - shape.rise < highest) return descendChunk(cursor, roll)
  const { y } = cursor
  const spiked = shape.floor === 'spikes'
  const run = Math.round(between(roll.seed, 1, 120, 180))
  const gap = spiked ? 70 : Math.round(between(roll.seed, 2, 75, 90))
  const top = level(y - shape.rise)
  const offset = spiked ? 10 : 0
  const cliff = cursor.x + run + offset + pillarWidth + gap
  const w = Math.round(between(roll.seed, 3, 220, 300))
  const bottom = y - (spiked ? 160 : 70)
  const pillar: Platform = {
    x: cursor.x + run + offset,
    y: top - 60,
    w: pillarWidth,
    h: bottom - (top - 60),
    mat: 'stone',
  }
  const floor = spiked
    ? [
        ground({ x: cursor.x, y, w: run }, roll),
        spikes(cursor.x + run, cliff - cursor.x - run, roll),
      ]
    : [ground({ x: cursor.x, y, w: cliff - cursor.x }, roll)]
  return piece([...floor, pillar, ground({ x: cliff, y: top, w }, roll)], { x: cliff + w, y: top })
}

export const shaftChunk = (cursor: Cursor, roll: Roll): Piece =>
  climb(cursor, roll, { rise: 270, floor: 'stone' })

export const towerChunk = (cursor: Cursor, roll: Roll): Piece =>
  climb(cursor, roll, { rise: 390, floor: 'stone' })

export const wellChunk = (cursor: Cursor, roll: Roll): Piece =>
  climb(cursor, roll, { rise: 270, floor: 'spikes' })
