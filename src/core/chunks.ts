import { eyeRadius, nestRadius } from './eyes'
import { clamp } from './geometry'
import { between, unit } from './random'
import type {
  Box,
  ChimeSpot,
  EyeSpot,
  HunterSpot,
  LockSpot,
  Platform,
  PlatformMaterial,
  Point,
  SpiderSpot,
} from './types'

export interface Cursor {
  x: number
  y: number
}

export interface Roll {
  seed: number
  hard: number
  height: number
}

export interface Piece {
  platforms: readonly Platform[]
  chimes: readonly ChimeSpot[]
  enemies: readonly HunterSpot[]
  eyes: readonly EyeSpot[]
  spiders: readonly SpiderSpot[]
  stones: readonly Point[]
  walls: readonly Platform[]
  locks: readonly LockSpot[]
  halls: readonly Box[]
  darks: readonly Box[]
  path: readonly Platform[]
  became?: 'descend'
  end: Cursor
}

const lowest = 1170
export const highest = 390
const grid = 30

export const level = (y: number): number => clamp(Math.round(y / grid) * grid, highest, lowest)

interface Span {
  x: number
  y: number
  w: number
}

export const ground = (span: Span, roll: Roll, mat: PlatformMaterial = 'stone'): Platform => ({
  x: span.x,
  y: span.y,
  w: Math.round(span.w),
  h: roll.height - span.y,
  mat,
})

export const spikes = (x: number, w: number, roll: Roll): Platform => ({
  x,
  y: roll.height - 30,
  w: Math.round(w),
  h: 30,
  mat: 'hazard',
})

export const piece = (
  platforms: readonly Platform[],
  end: Cursor,
  path: readonly Platform[],
): Piece => ({
  platforms,
  chimes: [],
  enemies: [],
  eyes: [],
  spiders: [],
  stones: [],
  walls: [],
  locks: [],
  halls: [],
  darks: [],
  path,
  end,
})

export const runChunk = (cursor: Cursor, roll: Roll): Piece => {
  const y = level(cursor.y + between(roll.seed, 1, -60, 60))
  const w = Math.round(between(roll.seed, 2, 220, 420))
  const mat = unit(roll.seed, 3) < 0.3 ? 'moss' : 'stone'
  const floor = ground({ x: cursor.x, y, w }, roll, mat)
  const arch: readonly Platform[] =
    unit(roll.seed, 4) < 0.5
      ? [
          {
            x: cursor.x + 40,
            y: Math.round(y - between(roll.seed, 5, 190, 240)),
            w: Math.round(between(roll.seed, 6, 120, 200)),
            h: 24,
            mat: 'stone',
          },
        ]
      : []
  return piece([floor, ...arch], { x: cursor.x + w, y }, [floor])
}

export const pitChunk = (cursor: Cursor, roll: Roll): Piece => {
  const y = level(cursor.y + between(roll.seed, 1, -50, 70))
  const rise = Math.max(0, cursor.y - y)
  const gap = Math.round(Math.min(between(roll.seed, 2, 75, 90 + 40 * roll.hard), 130 - rise * 0.6))
  const w = Math.round(between(roll.seed, 3, 200, 320))
  const floor = ground({ x: cursor.x + gap, y, w }, roll)
  return piece([spikes(cursor.x, gap, roll), floor], { x: cursor.x + gap + w, y }, [floor])
}

export interface Pads {
  pads: readonly Platform[]
  end: Cursor
}

export const padsAcross = (cursor: Cursor, roll: Roll, count: number): Pads =>
  Array.from({ length: count }).reduce<Pads>(
    (state, _, index) => {
      const gap = between(roll.seed, 10 + index, 55, 70 + 15 * roll.hard)
      const y = level(state.end.y + between(roll.seed, 20 + index, -45, 35))
      const w = Math.round(between(roll.seed, 30 + index, 80, 110))
      const shaky = unit(roll.seed, 90 + index) < roll.hard * 0.5
      const pad: Platform = {
        x: Math.round(state.end.x + gap),
        y,
        w,
        h: 18,
        mat: 'stone',
        ...(shaky ? { crumble: true as const } : {}),
      }
      return { pads: [...state.pads, pad], end: { x: pad.x + w, y } }
    },
    { pads: [], end: cursor },
  )

export const landing = (cursor: Cursor, pads: Pads, roll: Roll): Piece => {
  const gap = Math.round(between(roll.seed, 40, 60, 85))
  const y = level(pads.end.y + between(roll.seed, 41, -40, 50))
  const w = Math.round(between(roll.seed, 42, 200, 300))
  const x = pads.end.x + gap
  const floor = ground({ x, y, w }, roll)
  return piece([spikes(cursor.x, x - cursor.x, roll), ...pads.pads, floor], { x: x + w, y }, [
    ...pads.pads,
    floor,
  ])
}

export const stonesChunk = (cursor: Cursor, roll: Roll): Piece =>
  landing(cursor, padsAcross(cursor, roll, unit(roll.seed, 9) < 0.5 ? 2 : 3), roll)

export const gauntletChunk = (cursor: Cursor, roll: Roll): Piece => {
  const pads = padsAcross(cursor, roll, unit(roll.seed, 9) < 0.5 ? 3 : 4)
  const top = Math.min(...pads.pads.map((pad) => pad.y))
  const chime: ChimeSpot = {
    x: Math.round((cursor.x + pads.end.x) / 2),
    y: Math.max(70, Math.round(top - between(roll.seed, 50, 170, 230))),
    radius: 16,
  }
  return { ...landing(cursor, pads, roll), chimes: [chime] }
}

export const mossChunk = (cursor: Cursor, roll: Roll): Piece => {
  const y = level(cursor.y + between(roll.seed, 1, -30, 30))
  const w = Math.round(between(roll.seed, 2, 300, 440))
  const ledge: Platform = {
    x: cursor.x + 60,
    y: y - 210,
    w: Math.round(w / 2),
    h: 24,
    mat: 'stone',
  }
  const floor = ground({ x: cursor.x, y, w }, roll, 'moss')
  return piece([floor, ledge], { x: cursor.x + w, y }, [floor])
}

const catwalks = (start: number, end: number, y: number): readonly Platform[] =>
  Array.from({ length: Math.max(1, Math.floor((end - start) / 210)) }, (_, index) => ({
    x: start + index * 210,
    y: y - (index % 2 === 0 ? 85 : 125),
    w: 165,
    h: 18,
    mat: 'moss' as const,
  }))

export const hunterChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = Math.round(between(roll.seed, 1, 420, 560))
  const corridor = cursor.x + 70
  const hunter: HunterSpot = {
    x: Math.round(corridor + w / 2 - 17),
    y: y - 40,
    minX: corridor,
    maxX: corridor + w,
  }
  const floors = [
    ground({ x: cursor.x, y, w: 70 }, roll, 'moss'),
    ground({ x: corridor, y, w }, roll),
    ground({ x: corridor + w, y, w: 70 }, roll, 'moss'),
  ]
  return {
    ...piece(
      [...floors, ...catwalks(corridor, corridor + w, y)],
      { x: corridor + w + 70, y },
      floors,
    ),
    enemies: [hunter],
  }
}

export const eyeChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = Math.round(between(roll.seed, 1, 400, 540))
  const stone = Math.round(w * 0.36)
  const moss = Math.round(w * 0.28)
  const nest = roll.hard >= 0.6 && unit(roll.seed, 8) < 0.5
  const eye: EyeSpot = {
    x: cursor.x + Math.round(w / 2),
    y: y - (nest ? nestRadius : eyeRadius),
    minX: cursor.x + 10,
    maxX: cursor.x + w - 10,
    ...(nest ? { nest: true as const } : {}),
  }
  const floors = [
    ground({ x: cursor.x, y, w: stone }, roll),
    ground({ x: cursor.x + stone, y, w: moss }, roll, 'moss'),
    ground({ x: cursor.x + stone + moss, y, w: w - stone - moss }, roll),
  ]
  return { ...piece(floors, { x: cursor.x + w, y }, floors), eyes: [eye] }
}

const stairs = (cursor: Cursor, roll: Roll, step: { low: number; high: number }): Piece => {
  const count = unit(roll.seed, 60) < 0.5 ? 3 : 4
  const built = Array.from({ length: count }).reduce<Pads>(
    (state, _, index) => {
      const gap = Math.round(between(roll.seed, 61 + index, 40, 65))
      const y = level(state.end.y + between(roll.seed, 70 + index, step.low, step.high))
      const w = index === count - 1 ? 200 : Math.round(between(roll.seed, 80 + index, 140, 180))
      const x = state.end.x + gap
      return { pads: [...state.pads, ground({ x, y, w }, roll)], end: { x: x + w, y } }
    },
    { pads: [], end: cursor },
  )
  return piece(
    [spikes(cursor.x, built.end.x - cursor.x, roll), ...built.pads],
    built.end,
    built.pads,
  )
}

export const descendChunk = (cursor: Cursor, roll: Roll): Piece =>
  stairs(cursor, roll, { low: 90, high: 125 })

export const climbChunk = (cursor: Cursor, roll: Roll): Piece =>
  stairs(cursor, roll, { low: -85, high: -50 })

export const chasmChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const gap = Math.round(between(roll.seed, 1, 200, 212))
  const w = Math.round(between(roll.seed, 2, 220, 320))
  const floor = ground({ x: cursor.x + gap, y, w }, roll)
  return piece([spikes(cursor.x, gap, roll), floor], { x: cursor.x + gap + w, y }, [floor])
}

export const ledgeChunk = (cursor: Cursor, roll: Roll): Piece => {
  const run = Math.round(between(roll.seed, 1, 160, 240))
  const y = level(cursor.y - 120)
  const w = Math.round(between(roll.seed, 2, 220, 320))
  const x = cursor.x + run
  const low = ground({ x: cursor.x, y: cursor.y, w: run }, roll)
  const high = ground({ x, y, w }, roll)
  return piece([low, high], { x: x + w, y }, [low, high])
}
