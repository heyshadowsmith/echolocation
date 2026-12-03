import type { Level, Platform } from '../types'
import { room } from './fixtures'

export const wall: Platform = { x: 520, y: 400, w: 20, h: 60, mat: 'hollow' }
export const level: Level = {
  ...room,
  enemies: [],
  platforms: [...room.platforms, wall, { x: 700, y: 300, w: 20, h: 40, mat: 'hollow' }],
  stones: [{ x: 115, y: 485 }],
  halls: [{ x: 200, y: 400, w: 230, h: 100 }],
  darks: [{ x: 730, y: 300, w: 240, h: 200 }],
}
