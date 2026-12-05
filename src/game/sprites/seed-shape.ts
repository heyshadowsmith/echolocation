import type { Point } from '@/core/types'

type Context = CanvasRenderingContext2D
export type Pair = readonly [number, number]

export const heldReach = { x: 10, y: 7 }

export const crackInk = '#8FD4FF'
export const coreInk = '#EAF7FF'
export const shellInk = '#1B1D22'
const edgeInk = '#3A3E46'

export const shell: readonly Pair[] = [
  [0, -9],
  [7, -4],
  [7, 4],
  [0, 7],
  [-7, 4],
  [-6, -5],
]
export const cracks: readonly (readonly Pair[])[] = [
  [
    [-4, -5],
    [0, -1],
    [3, -3],
    [5, 3],
  ],
  [
    [0, -1],
    [-2, 5],
  ],
]

export const random = (seed: number): number => {
  const value = Math.sin(seed * 12.9898) * 43_758.5453
  return value - Math.floor(value)
}

export const frameOf = (shares: readonly number[], share: number): number => {
  const total = shares.reduce((sum, item) => sum + item, 0)
  const at = share * total
  const ends = shares.map((_, index) => shares.slice(0, index + 1).reduce((s, v) => s + v, 0))
  const found = ends.findIndex((end) => at < end)
  return found === -1 ? shares.length - 1 : found
}

const turn = (point: Pair, angle: number): Pair => [
  point[0] * Math.cos(angle) - point[1] * Math.sin(angle),
  point[0] * Math.sin(angle) + point[1] * Math.cos(angle),
]

export const placed = (at: Point, points: readonly Pair[], angle: number): readonly Pair[] =>
  points.map((point) => {
    const turned = turn(point, angle)
    return [at.x + turned[0], at.y + turned[1]]
  })

export const pathOf = (points: readonly Pair[], closed: boolean): Path2D => {
  const path = new Path2D()
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  }
  if (closed) path.closePath()
  return path
}

export const dot = (
  context: Context,
  at: Point,
  { radius, color, alpha }: { radius: number; color: string; alpha: number },
) => {
  const path = new Path2D()
  path.arc(at.x, at.y, radius, 0, Math.PI * 2)
  context.globalAlpha = alpha
  context.fillStyle = color
  context.fill(path)
}

export const ring = (context: Context, at: Point, radius: number, alpha: number) => {
  const path = new Path2D()
  path.arc(at.x, at.y, radius, 0, Math.PI * 2)
  context.globalAlpha = alpha
  context.strokeStyle = crackInk
  context.lineWidth = 0.8
  context.stroke(path)
}

export const line = (context: Context, points: readonly Pair[], color: string, width: number) => {
  context.strokeStyle = color
  context.lineWidth = width
  context.stroke(pathOf(points, false))
}

export const drawShell = (
  context: Context,
  at: Point,
  { glow, angle, alpha }: { glow: number; angle: number; alpha: number },
) => {
  context.lineCap = 'round'
  context.lineJoin = 'round'
  dot(context, at, { radius: 8 + glow * 7, color: crackInk, alpha: alpha * (0.06 + glow * 0.14) })
  context.globalAlpha = alpha
  context.fillStyle = shellInk
  context.strokeStyle = edgeInk
  context.lineWidth = 0.8
  const body = pathOf(placed(at, shell, angle), true)
  context.fill(body)
  context.stroke(body)
  const lines = cracks.map((crack) => placed(at, crack, angle))
  context.globalAlpha = alpha * (0.4 + glow * 0.6)
  for (const crack of lines) line(context, crack, crackInk, 1.1 + glow * 0.9)
  if (glow <= 0.75) return
  context.globalAlpha = alpha * Math.min(1, (glow - 0.75) * 4)
  for (const crack of lines) line(context, crack, coreInk, 0.6)
}
