import { eyeRadius } from './eyes'
import {
  ground,
  hunterChunk,
  landing,
  level,
  padsAcross,
  piece,
  type Cursor,
  type Piece,
  type Roll,
} from './chunks'
import { between, unit } from './random'
import { crumbleChunk } from './wall-chunks'
import type { ChimeSpot, HunterSpot, Platform } from './types'

const slab = (x: number, y: number, size: { w: number; h: number }): Platform => ({
  x,
  y,
  ...size,
  mat: 'stone',
})

export const cacheChunk = (cursor: Cursor, roll: Roll): Piece => {
  const y = level(cursor.y + between(roll.seed, 1, -30, 30))
  const w = Math.round(between(roll.seed, 2, 400, 480))
  const floor = ground({ x: cursor.x, y, w }, roll)
  const nook = cursor.x + w - 220
  const shelf = slab(nook, y - 90, { w: 170, h: 18 })
  const roof = slab(nook - 10, y - 170, { w: 180, h: 20 })
  const back = slab(nook + 150, y - 150, { w: 20, h: 60 })
  const wall: Platform = { ...slab(nook, y - 150, { w: 20, h: 60 }), mat: 'hollow' }
  return {
    ...piece([floor, shelf, roof, back, wall], { x: cursor.x + w, y }, [floor]),
    stones: [{ x: nook + 85, y: y - 110 }],
    walls: [wall],
  }
}

export const denChunk = (cursor: Cursor, roll: Roll): Piece => {
  const base = hunterChunk(cursor, roll)
  const corridor = base.path[1] as Platform
  const eye = {
    x: Math.round(corridor.x + corridor.w * 0.2),
    y: corridor.y - eyeRadius,
    minX: corridor.x + 10,
    maxX: corridor.x + corridor.w - 10,
  }
  return { ...base, eyes: [eye] }
}

export const bridgeChunk = (cursor: Cursor, roll: Roll): Piece => {
  const shaken = crumbleChunk(cursor, roll)
  const far = shaken.path.at(-1) as Platform
  const stretch = Math.round(between(roll.seed, 60, 380, 460))
  const floor = ground({ x: far.x, y: far.y, w: stretch }, roll)
  const hunter: HunterSpot = {
    x: far.x + stretch - 60,
    y: far.y - 40,
    minX: far.x,
    maxX: far.x + stretch,
  }
  return {
    ...piece(
      [...shaken.platforms.filter((item) => item !== far), floor],
      { x: floor.x + floor.w, y: far.y },
      [...shaken.path.slice(0, -1), floor],
    ),
    enemies: [hunter],
  }
}

export const lureChunk = (cursor: Cursor, roll: Roll): Piece => {
  const entry = ground({ x: cursor.x, y: cursor.y, w: 140 }, roll)
  const low = level(cursor.y + 90)
  const w = Math.round(between(roll.seed, 1, 460, 560))
  const corridor = ground({ x: cursor.x + 140, y: low, w }, roll)
  const exit = ground({ x: corridor.x + w, y: low - 90, w: 160 }, roll, 'moss')
  const hunter: HunterSpot = {
    x: Math.round(corridor.x + w * 0.55),
    y: low - 40,
    minX: corridor.x,
    maxX: corridor.x + w,
  }
  return {
    ...piece([entry, corridor, exit], { x: exit.x + exit.w, y: exit.y }, [entry, corridor, exit]),
    enemies: [hunter],
  }
}

const orders = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const

export const lockChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = 1120
  const floor = ground({ x: cursor.x, y, w }, roll)
  const bells: readonly ChimeSpot[] = [0, 1, 2].map((index) => ({
    x: cursor.x + 220 + index * 300,
    y: y - 180,
    radius: 16,
  }))
  const gate = slab(cursor.x + w - 120, 30, { w: 30, h: y - 30 })
  const order = orders[Math.floor(unit(roll.seed, 5) * orders.length)] as (typeof orders)[number]
  return {
    ...piece([floor, gate], { x: cursor.x + w, y }, [floor]),
    chimes: bells,
    locks: [{ bells: [0, 1, 2], order, gate, entry: cursor.x + 80 }],
  }
}

export const hallChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = Math.round(between(roll.seed, 1, 640, 780))
  const floor = ground({ x: cursor.x, y, w }, roll)
  const vault = slab(cursor.x + 60, y - 280, { w: w - 120, h: 24 })
  return {
    ...piece([floor, vault], { x: cursor.x + w, y }, [floor]),
    halls: [{ x: cursor.x, y: y - 280, w, h: 280 }],
  }
}

export const darkChunk = (cursor: Cursor, roll: Roll): Piece => {
  const crossed = landing(cursor, padsAcross(cursor, roll, 4), roll)
  return {
    ...crossed,
    darks: [{ x: cursor.x, y: 0, w: crossed.end.x - cursor.x, h: roll.height }],
  }
}
