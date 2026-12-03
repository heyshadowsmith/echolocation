import {
  descendChunk,
  ground,
  landing,
  type Pads,
  highest,
  level,
  piece,
  spikes,
  type Cursor,
  type Piece,
  type Roll,
} from './chunks'
import { between, unit } from './random'
import type { Platform, SpiderSpot } from './types'

interface Climb {
  rise: number
  floor: 'stone' | 'spikes'
  guarded: boolean
}

const pillarWidth = 30

const climb = (cursor: Cursor, roll: Roll, shape: Climb): Piece => {
  if (cursor.y - shape.rise < highest) return { ...descendChunk(cursor, roll), became: 'descend' }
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
  const base = ground({ x: cursor.x, y, w: spiked ? run : cliff - cursor.x }, roll)
  const floor = spiked ? [base, spikes(cursor.x + run, cliff - cursor.x - run, roll)] : [base]
  const lurking = roll.hard >= 0.6 && (shape.guarded || unit(roll.seed, 7) < 0.6)
  const spider: SpiderSpot = { x: cliff, y: top + 40, side: -1, minY: top + 15, maxY: y - 12 }
  const summit = ground({ x: cliff, y: top, w }, roll)
  return {
    ...piece([...floor, pillar, summit], { x: cliff + w, y: top }, [base, summit]),
    spiders: lurking ? [spider] : [],
  }
}

export const shaftChunk = (cursor: Cursor, roll: Roll): Piece =>
  climb(cursor, roll, { rise: 270, floor: 'stone', guarded: false })

export const towerChunk = (cursor: Cursor, roll: Roll): Piece =>
  climb(cursor, roll, { rise: 390, floor: 'stone', guarded: false })

export const wellChunk = (cursor: Cursor, roll: Roll): Piece =>
  climb(cursor, roll, { rise: 270, floor: 'spikes', guarded: true })

const shaky = (cursor: Cursor, roll: Roll): Pads =>
  Array.from({ length: unit(roll.seed, 9) < 0.5 ? 4 : 5 }).reduce<Pads>(
    (state, _, index) => {
      const gap = Math.round(between(roll.seed, 10 + index, 70, 90))
      const y = level(state.end.y + between(roll.seed, 20 + index, -30, 15))
      const w = Math.round(between(roll.seed, 30 + index, 85, 100))
      const ledge: Platform = { x: state.end.x + gap, y, w, h: 18, mat: 'stone', crumble: true }
      return { pads: [...state.pads, ledge], end: { x: ledge.x + w, y } }
    },
    { pads: [], end: cursor },
  )

export const crumbleChunk = (cursor: Cursor, roll: Roll): Piece =>
  landing(cursor, shaky(cursor, roll), roll)
