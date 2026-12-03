import { eyeRadius } from './eyes'
import { ground, level, piece, type Cursor, type Piece, type Roll } from './chunks'
import { between, unit } from './random'
import { shaftChunk } from './wall-chunks'
import type { Box, Platform, Point } from './types'

const slab = (x: number, y: number, size: { w: number; h: number }): Platform => ({
  x,
  y,
  ...size,
  mat: 'stone',
})

interface Nook {
  platforms: readonly Platform[]
  wall: Platform
  stone: Point
}

export const nookAt = (x: number, y: number): Nook => {
  const wall: Platform = { ...slab(x, y - 150, { w: 10, h: 60 }), mat: 'hollow' }
  return {
    platforms: [
      slab(x, y - 90, { w: 170, h: 18 }),
      slab(x - 10, y - 170, { w: 180, h: 20 }),
      slab(x + 150, y - 150, { w: 20, h: 60 }),
      wall,
    ],
    wall,
    stone: { x: x + 85, y: y - 110 },
  }
}

export const forkChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = 720
  const floor = ground({ x: cursor.x, y, w }, roll)
  const pads = [90, 250, 410, 570].map((at) => slab(cursor.x + at, y - 90, { w: 100, h: 18 }))
  const eye = {
    x: cursor.x + Math.round(between(roll.seed, 1, 260, 460)),
    y: y - eyeRadius,
    minX: cursor.x + 10,
    maxX: cursor.x + w - 10,
  }
  return { ...piece([floor, ...pads], { x: cursor.x + w, y }, [floor]), eyes: [eye] }
}

export const detourChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = Math.round(between(roll.seed, 1, 620, 680))
  const floor = ground({ x: cursor.x, y, w }, roll)
  const steps = [470, 320, 170].map((at, index) =>
    slab(cursor.x + at, y - 80 * (index + 1), { w: 110, h: 18 }),
  )
  const shelf = slab(cursor.x + 20, y - 320, { w: 130, h: 18 })
  const roof = slab(cursor.x + 10, y - 400, { w: 160, h: 20 })
  const back = slab(cursor.x + 10, y - 380, { w: 20, h: 60 })
  return {
    ...piece([floor, ...steps, shelf, roof, back], { x: cursor.x + w, y }, [floor]),
    stones: [{ x: cursor.x + 85, y: y - 340 }],
  }
}

export const cathedralChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const spans: readonly (readonly [number, number, number])[] = [
    [0, 200, 0],
    [200, 80, 80],
    [280, 180, 0],
    [460, 80, 80],
    [540, 180, 0],
    [720, 80, 80],
    [800, 160, 0],
  ]
  const floors = spans.map(([at, w, rise]) => ground({ x: cursor.x + at, y: y - rise, w }, roll))
  const w = 960
  const vault = slab(cursor.x + 40, y - 330, { w: w - 80, h: 24 })
  const hall: Box = { x: cursor.x, y: y - 330, w, h: 330 }
  return {
    ...piece([...floors, vault], { x: cursor.x + w, y }, floors),
    halls: [hall],
  }
}

export const galleryChunk = (cursor: Cursor, roll: Roll): Piece => {
  const { y } = cursor
  const w = 900
  const floor = ground({ x: cursor.x, y, w }, roll)
  const nooks = [80, 380, 680].map((at) => nookAt(cursor.x + at, y))
  const hidden = Math.floor(unit(roll.seed, 3) * nooks.length)
  return {
    ...piece([floor, ...nooks.flatMap((nook) => nook.platforms)], { x: cursor.x + w, y }, [floor]),
    stones: nooks.filter((_, index) => index === hidden).map((nook) => nook.stone),
    walls: nooks.map((nook) => nook.wall),
  }
}

export interface Finale {
  platforms: readonly Platform[]
  path: readonly Platform[]
  exit: Box
  width: number
}

const exitOn = (floor: Platform): Box => ({
  x: floor.x + floor.w - 90,
  y: floor.y - 85,
  w: 44,
  h: 85,
})

export const rightFinale = (cursor: Cursor, roll: Roll): Finale => {
  const y = level(cursor.y + unit(roll.seed, 99) * 80 - 40)
  const ledge = ground({ x: cursor.x, y, w: 260 }, roll)
  return { platforms: [ledge], path: [ledge], exit: exitOn(ledge), width: cursor.x + 260 + 30 }
}

export const upFinale = (cursor: Cursor, roll: Roll): Finale => {
  const climb = shaftChunk(cursor, roll)
  const summit = climb.path.at(-1) as Platform
  return {
    platforms: climb.platforms,
    path: climb.path,
    exit: exitOn(summit),
    width: summit.x + summit.w + 30,
  }
}

export const downFinale = (cursor: Cursor, roll: Roll): Finale => {
  const edge = ground({ x: cursor.x, y: cursor.y, w: 120 }, roll)
  const low = ground({ x: cursor.x + 120, y: level(cursor.y + 330), w: 280 }, roll)
  return {
    platforms: [edge, low],
    path: [edge, low],
    exit: exitOn(low),
    width: low.x + low.w + 30,
  }
}
