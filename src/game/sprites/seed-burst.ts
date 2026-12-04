import type { Point } from '@/core/types'
import { effectTimes, type SeedFx } from '../effects'
import {
  coreInk,
  crackInk,
  cracks,
  dot,
  drawShell,
  frameOf,
  line,
  pathOf,
  placed,
  random,
  shell,
  shellInk,
  type Pair,
} from './seed-shape'

type Context = CanvasRenderingContext2D

const burstShares = [40, 60, 70, 70, 120, 160] as const

const shards = (
  context: Context,
  at: Point,
  { reach, spin, alpha }: { reach: number; spin: number; alpha: number },
) => {
  const groups = [
    [0, 1],
    [1, 2, 3],
    [3, 4],
    [4, 5, 0],
  ] as const
  for (const [index, group] of groups.entries()) {
    const points = group.map((item) => shell[item] as Pair)
    const middle: Pair = [
      points.reduce((sum, point) => sum + point[0], 0) / points.length,
      points.reduce((sum, point) => sum + point[1], 0) / points.length,
    ]
    const length = Math.hypot(middle[0], middle[1]) || 1
    const center = {
      x: at.x + (middle[0] / length) * reach,
      y: at.y + (middle[1] / length) * reach,
    }
    const piece = [[0, 0] as Pair, ...points].map((point): Pair => [
      point[0] - middle[0] * 0.3,
      point[1] - middle[1] * 0.3,
    ])
    const body = pathOf(placed(center, piece, spin * (index % 2 === 0 ? -1 : 1)), true)
    context.globalAlpha = alpha
    context.fillStyle = shellInk
    context.strokeStyle = crackInk
    context.lineWidth = 0.8
    context.fill(body)
    context.stroke(body)
  }
}

const embers = (
  context: Context,
  at: Point,
  { count, reach, alpha }: { count: number; reach: number; alpha: number },
) => {
  for (let index = 0; index < count; index += 1) {
    const spot = {
      x: at.x + (random(index + 40) - 0.5) * reach,
      y: at.y + (random(index + 80) - 0.6) * reach * 0.8,
    }
    dot(context, spot, {
      radius: 0.8,
      color: index % 2 === 0 ? coreInk : crackInk,
      alpha: alpha * (0.5 + random(index) * 0.5),
    })
  }
}

const burstFrames: readonly ((context: Context, at: Point) => void)[] = [
  (context, at) => {
    dot(context, at, { radius: 13, color: crackInk, alpha: 0.25 })
    drawShell(context, at, { glow: 1, angle: 0, alpha: 1 })
    context.globalAlpha = 1
    for (const crack of cracks) line(context, placed(at, crack, 0), coreInk, 2.2)
  },
  (context, at) => {
    dot(context, at, { radius: 17, color: crackInk, alpha: 0.35 })
    dot(context, at, { radius: 12, color: coreInk, alpha: 0.9 })
    shards(context, at, { reach: 3, spin: 0.2, alpha: 1 })
  },
  (context, at) => {
    dot(context, at, { radius: 7, color: coreInk, alpha: 0.7 })
    shards(context, at, { reach: 8, spin: 0.6, alpha: 1 })
  },
  (context, at) => {
    shards(context, at, { reach: 13, spin: 1.1, alpha: 0.8 })
    embers(context, at, { count: 6, reach: 18, alpha: 0.9 })
  },
  (context, at) => {
    shards(context, at, { reach: 17, spin: 1.6, alpha: 0.45 })
    embers(context, at, { count: 8, reach: 26, alpha: 0.7 })
  },
  (context, at) => {
    embers(context, at, { count: 6, reach: 30, alpha: 0.35 })
  },
]

export const drawBursts = (context: Context, fx: SeedFx[], time: number) => {
  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (const item of fx) {
    if (item.kind !== 'burst') continue
    const share = (time - item.born) / effectTimes.burstLife
    if (share < 0 || share >= 1) continue
    burstFrames[frameOf(burstShares, share)]?.(context, item)
  }
  context.restore()
}
