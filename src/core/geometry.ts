import type { Box, Point } from './types'

export interface RayHit extends Point {
  distance: number
  nx: number
  ny: number
}

export const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value))

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)

export const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

export const centerOf = (box: Box): Point => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 })

const slab = (origin: number, direction: number, low: number, high: number): [number, number] => {
  if (direction === 0) {
    return origin > low && origin < high ? [-Infinity, Infinity] : [Infinity, -Infinity]
  }
  const a = (low - origin) / direction
  const b = (high - origin) / direction
  return a < b ? [a, b] : [b, a]
}

export const castRay = (
  origin: Point,
  direction: Point,
  box: Box,
  range: number,
): RayHit | undefined => {
  const [xNear, xFar] = slab(origin.x, direction.x, box.x, box.x + box.w)
  const [yNear, yFar] = slab(origin.y, direction.y, box.y, box.y + box.h)
  const near = Math.max(xNear, yNear)
  const far = Math.min(xFar, yFar)
  if (near > far || near <= 0 || near > range) return undefined
  const alongX = xNear > yNear
  return {
    x: origin.x + direction.x * near,
    y: origin.y + direction.y * near,
    distance: near,
    nx: alongX ? -Math.sign(direction.x) : 0,
    ny: alongX ? 0 : -Math.sign(direction.y),
  }
}

export const reflect = (direction: Point, hit: RayHit): Point => {
  const dot = direction.x * hit.nx + direction.y * hit.ny
  return { x: direction.x - 2 * dot * hit.nx, y: direction.y - 2 * dot * hit.ny }
}

export const noise = (seed: number): number => {
  const value = Math.sin(seed * 12.9898) * 43_758.5453
  return value - Math.floor(value)
}
