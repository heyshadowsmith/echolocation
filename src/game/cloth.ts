import type { Point } from '@/core/types'

export interface Rope {
  points: Point[]
  previous: Point[]
  segment: number
}

const gravity = 420
const damping = 0.9

export const createRope = (anchor: Point, count: number, segment: number): Rope => {
  const points = Array.from({ length: count }, (_, index) => ({
    x: anchor.x,
    y: anchor.y + index * segment,
  }))
  return { points, previous: points.map((point) => ({ ...point })), segment }
}

const settle = (rope: Rope, anchor: Point) => {
  const first = rope.points[0]
  if (first !== undefined) Object.assign(first, anchor)
  for (let index = 1; index < rope.points.length; index += 1) {
    const before = rope.points[index - 1] as Point
    const point = rope.points[index] as Point
    const dx = point.x - before.x
    const dy = point.y - before.y
    const length = Math.hypot(dx, dy) || 1
    const pull = (length - rope.segment) / length
    point.x -= dx * pull
    point.y -= dy * pull
  }
}

export const stepRope = (rope: Rope, anchor: Point, dt: number, sway: number) => {
  for (const [index, point] of rope.points.entries()) {
    if (index === 0) continue
    const previous = rope.previous[index] as Point
    const vx = (point.x - previous.x) * damping
    const vy = (point.y - previous.y) * damping
    previous.x = point.x
    previous.y = point.y
    point.x += vx + sway * index * 12 * dt * dt
    point.y += vy + gravity * dt * dt
  }
  for (let pass = 0; pass < 3; pass += 1) settle(rope, anchor)
}

export const snapRope = (rope: Rope, anchor: Point) => {
  const fresh = createRope(anchor, rope.points.length, rope.segment)
  rope.points = fresh.points
  rope.previous = fresh.previous
}
