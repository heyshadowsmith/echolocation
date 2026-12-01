import { clamp } from './geometry'
import { between, unit } from './random'
import type { ChimeSpot, EyeSpot, HunterSpot, Platform, PlatformMaterial } from './types'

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
  end: Cursor
}

const lowest = 1170
const highest = 390
const grid = 30

export const level = (y: number): number => clamp(Math.round(y / grid) * grid, highest, lowest)

interface Span {
  x: number
  y: number
  w: number
}

const ground = (span: Span, roll: Roll, mat: PlatformMaterial = 'stone'): Platform => ({
  x: span.x,
  y: span.y,
  w: Math.round(span.w),
  h: roll.height - span.y,
  mat,
})

const spikes = (x: number, w: number, roll: Roll): Platform => ({
  x,
  y: roll.height - 30,
  w: Math.round(w),
  h: 30,
  mat: 'hazard',
})

const piece = (platforms: readonly Platform[], end: Cursor): Piece => ({
  platforms,
  chimes: [],
  enemies: [],
  eyes: [],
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
  return piece([floor, ...arch], { x: cursor.x + w, y })
}

export const pitChunk = (cursor: Cursor, roll: Roll): Piece => {
  const y = level(cursor.y + between(roll.seed, 1, -50, 70))
  const rise = Math.max(0, cursor.y - y)
  const gap = Math.round(Math.min(between(roll.seed, 2, 60, 70 + 40 * roll.hard), 110 - rise * 0.6))
  const w = Math.round(between(roll.seed, 3, 200, 320))
  return piece([spikes(cursor.x, gap, roll), ground({ x: cursor.x + gap, y, w }, roll)], {
    x: cursor.x + gap + w,
    y,
  })
}

interface Pads {
  pads: readonly Platform[]
  end: Cursor
}

const padsAcross = (cursor: Cursor, roll: Roll, count: number): Pads =>
  Array.from({ length: count }).reduce<Pads>(
    (state, _, index) => {
      const gap = between(roll.seed, 10 + index, 55, 70 + 15 * roll.hard)
      const y = level(state.end.y + between(roll.seed, 20 + index, -45, 35))
      const w = Math.round(between(roll.seed, 30 + index, 80, 110))
      const pad: Platform = { x: Math.round(state.end.x + gap), y, w, h: 18, mat: 'stone' }
      return { pads: [...state.pads, pad], end: { x: pad.x + w, y } }
    },
    { pads: [], end: cursor },
  )

const landing = (cursor: Cursor, pads: Pads, roll: Roll): Piece => {
  const gap = Math.round(between(roll.seed, 40, 60, 85))
  const y = level(pads.end.y + between(roll.seed, 41, -40, 50))
  const w = Math.round(between(roll.seed, 42, 200, 300))
  const x = pads.end.x + gap
  return piece([spikes(cursor.x, x - cursor.x, roll), ...pads.pads, ground({ x, y, w }, roll)], {
    x: x + w,
    y,
  })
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
  return piece([ground({ x: cursor.x, y, w }, roll, 'moss'), ledge], { x: cursor.x + w, y })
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
  return {
    platforms: [
      ground({ x: cursor.x, y, w: 70 }, roll, 'moss'),
      ground({ x: corridor, y, w }, roll),
      ground({ x: corridor + w, y, w: 70 }, roll, 'moss'),
      ...catwalks(corridor, corridor + w, y),
    ],
    chimes: [],
    enemies: [hunter],
    eyes: [],
    end: { x: corridor + w + 70, y },
  }
}

export const eyeChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = Math.round(between(roll.seed, 1, 400, 540))
  const stone = Math.round(w * 0.36)
  const moss = Math.round(w * 0.28)
  const eye: EyeSpot = {
    x: cursor.x + Math.round(w / 2),
    y: y - 12,
    minX: cursor.x + 10,
    maxX: cursor.x + w - 10,
  }
  return {
    platforms: [
      ground({ x: cursor.x, y, w: stone }, roll),
      ground({ x: cursor.x + stone, y, w: moss }, roll, 'moss'),
      ground({ x: cursor.x + stone + moss, y, w: w - stone - moss }, roll),
    ],
    chimes: [],
    enemies: [],
    eyes: [eye],
    end: { x: cursor.x + w, y },
  }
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
  return piece([spikes(cursor.x, built.end.x - cursor.x, roll), ...built.pads], built.end)
}

export const descendChunk = (cursor: Cursor, roll: Roll): Piece =>
  stairs(cursor, roll, { low: 90, high: 125 })

export const climbChunk = (cursor: Cursor, roll: Roll): Piece =>
  stairs(cursor, roll, { low: -85, high: -50 })

export const chasmChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const gap = Math.round(between(roll.seed, 1, 170, 180))
  const w = Math.round(between(roll.seed, 2, 220, 320))
  return piece([spikes(cursor.x, gap, roll), ground({ x: cursor.x + gap, y, w }, roll)], {
    x: cursor.x + gap + w,
    y,
  })
}

export const ledgeChunk = (cursor: Cursor, roll: Roll): Piece => {
  const run = Math.round(between(roll.seed, 1, 160, 240))
  const y = level(cursor.y - 120)
  const w = Math.round(between(roll.seed, 2, 220, 320))
  const x = cursor.x + run
  return piece([ground({ x: cursor.x, y: cursor.y, w: run }, roll), ground({ x, y, w }, roll)], {
    x: x + w,
    y,
  })
}

export const shaftChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const run = Math.round(between(roll.seed, 1, 120, 180))
  const gap = Math.round(between(roll.seed, 2, 75, 90))
  const top = level(y - 270)
  const cliff = cursor.x + run + 30 + gap
  const w = Math.round(between(roll.seed, 3, 220, 300))
  const pillar: Platform = {
    x: cursor.x + run,
    y: top - 60,
    w: 30,
    h: y - 70 - (top - 60),
    mat: 'stone',
  }
  return piece(
    [
      ground({ x: cursor.x, y, w: cliff - cursor.x }, roll),
      pillar,
      ground({ x: cliff, y: top, w }, roll),
    ],
    { x: cliff + w, y: top },
  )
}
