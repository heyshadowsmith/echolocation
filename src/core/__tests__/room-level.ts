import type { Level, Platform } from '../types'
import { room } from './fixtures'

export const wall: Platform = { x: 520, y: 400, w: 20, h: 60, mat: 'hollow' }
export const gate: Platform = { x: 940, y: 30, w: 30, h: 470, mat: 'stone' }
export const level: Level = {
  ...room,
  enemies: [],
  platforms: [...room.platforms, wall, gate, { x: 700, y: 300, w: 20, h: 40, mat: 'hollow' }],
  chimes: [
    { x: 400, y: 320, radius: 16 },
    { x: 600, y: 320, radius: 16 },
    { x: 800, y: 320, radius: 16 },
  ],
  stones: [{ x: 115, y: 485 }],
  locks: [{ bells: [0, 1, 2], order: [2, 0, 1], gate, entry: 50 }],
  halls: [{ x: 200, y: 400, w: 230, h: 100 }],
  darks: [{ x: 730, y: 300, w: 240, h: 200 }],
}
