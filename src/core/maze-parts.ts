import type { Cursor, Piece } from './chunks'
import { tunings } from './creatures.tunings'
import type { Side } from './maze'
import type { Box, EyeSpot, HunterSpot, Platform, Point, SpiderSpot } from './types'

export const band = 1300
export const floorY = 780
export const landing = 200
export const wall = 30
export const hole = { at: 55, w: 90 }
const door = 210
const rung = { w: 30, h: 14, step: 90 }
const stair = { w: 90, rise: 90 }

export interface Frame {
  dx: number
  dy: number
  span: number
  flip: boolean
}

const xOf = (frame: Frame, x: number, w: number): number =>
  frame.dx + (frame.flip ? frame.span - x - w : x)

export const boxIn = <T extends Box>(frame: Frame, item: T): T => ({
  ...item,
  x: xOf(frame, item.x, item.w),
  y: item.y + frame.dy,
})

const pointIn = <T extends Point>(frame: Frame, item: T, w = 0): T => ({
  ...item,
  x: xOf(frame, item.x, w),
  y: item.y + frame.dy,
})

const patrolIn = <T extends EyeSpot | HunterSpot>(frame: Frame, item: T, w = 0): T => {
  const ends = [xOf(frame, item.minX, 0), xOf(frame, item.maxX, 0)]
  return { ...pointIn(frame, item, w), minX: Math.min(...ends), maxX: Math.max(...ends) }
}

const spiderIn = (frame: Frame, item: SpiderSpot): SpiderSpot => ({
  ...pointIn(frame, item),
  side: frame.flip ? (-item.side as Side) : item.side,
  minY: item.minY + frame.dy,
  maxY: item.maxY + frame.dy,
})

export const pieceIn = (frame: Frame, piece: Piece): Piece => ({
  ...piece,
  platforms: piece.platforms.map((item) => boxIn(frame, item)),
  chimes: piece.chimes.map((item) => pointIn(frame, item)),
  enemies: piece.enemies.map((item) => patrolIn(frame, item, tunings.body.hunter.w)),
  eyes: piece.eyes.map((item) => patrolIn(frame, item)),
  spiders: piece.spiders.map((item) => spiderIn(frame, item)),
  stones: piece.stones.map((item) => pointIn(frame, item)),
  walls: piece.walls.map((item) => boxIn(frame, item)),
  halls: piece.halls.map((item) => boxIn(frame, item)),
  darks: piece.darks.map((item) => boxIn(frame, item)),
  path: piece.path.map((item) => boxIn(frame, item)),
  end: pointIn(frame, piece.end),
})

export const floorAt = (x: number, y: number, w: number, top: number): Platform => ({
  x,
  y: top + y,
  w,
  h: band - y,
  mat: 'stone',
})

export const landingAt = (x: number, top: number, holed: boolean): readonly Platform[] =>
  holed
    ? [
        floorAt(x, floorY, hole.at, top),
        floorAt(x + hole.at + hole.w, floorY, landing - hole.at - hole.w, top),
      ]
    : [floorAt(x, floorY, landing, top)]

export const wallAt = (x: number, top: number, open: boolean): readonly Platform[] =>
  open
    ? [{ x, y: top, w: wall, h: floorY - door, mat: 'stone' }, floorAt(x, floorY, wall, top)]
    : [{ x, y: top, w: wall, h: band, mat: 'stone' }]

const rungCount = Math.floor((band - 1) / rung.step)

const chimney = { w: 20, mouth: 120 }

export const rungsAt = (x: number, lowerTop: number): readonly Platform[] => [
  ...[x - chimney.w, x + hole.w].map((at) => ({
    x: at,
    y: lowerTop,
    w: chimney.w,
    h: floorY - chimney.mouth,
    mat: 'stone' as const,
  })),
  ...Array.from({ length: rungCount }, (_, index) => ({
    x: x + (index % 2) * (hole.w - rung.w),
    y: lowerTop + floorY - rung.step * (index + 1),
    w: rung.w,
    h: rung.h,
    mat: 'stone' as const,
  })),
]

const risesOf = (heights: readonly number[]): readonly number[] =>
  heights.slice(1).map((height, index) => (heights[index] as number) - height)

export const rungRisesAt = (x: number, lowerTop: number): readonly number[] =>
  risesOf([
    lowerTop + floorY,
    ...rungsAt(x, lowerTop)
      .filter((item) => item.h === rung.h)
      .map((item) => item.y),
    lowerTop + floorY - band,
  ])

export const holeAt = (x: number, top: number): number => {
  const [near, far] = landingAt(x, top, true) as readonly [Platform, Platform]
  return far.x - near.x - near.w
}

export interface Stairs {
  platforms: readonly Platform[]
  rises: readonly number[]
  end: Cursor
}

export const stairsTo = (from: Cursor, y: number): Stairs => {
  const drop = y - from.y
  const count = Math.ceil(Math.abs(drop) / stair.rise)
  const heights = Array.from(
    { length: count },
    (_, index) => from.y + Math.sign(drop) * Math.min(stair.rise * (index + 1), Math.abs(drop)),
  )
  return {
    platforms: heights.map((height, index) =>
      floorAt(from.x + stair.w * index, height, stair.w, 0),
    ),
    rises: risesOf([from.y, ...heights]),
    end: { x: from.x + stair.w * count, y },
  }
}
