import { noise } from '@/core/geometry'
import { inkOf } from '@/core/ink'
import type { Wall } from '@/core/types'
import type { Shatter } from '../animator'
import { effectTimes } from '../effects'

type Context = CanvasRenderingContext2D

const { shardLife, crackTime, flashTime } = effectTimes
const shardCount = 9
const gravity = 700

const crack = (context: Context, wall: Wall, grown: number) => {
  const { x, y, w, h } = wall.platform
  const center = { x: x + w / 2, y: y + h / 2 }
  context.beginPath()
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2 + noise(x + index * 11) * 0.9
    const reach = Math.max(w, h) * 0.45 * grown
    const bend = (noise(y + index * 5) - 0.5) * 0.8
    context.moveTo(center.x, center.y)
    context.lineTo(
      center.x + Math.cos(angle + bend) * reach * 0.5,
      center.y + Math.sin(angle + bend) * reach * 0.5,
    )
    context.lineTo(center.x + Math.cos(angle) * reach, center.y + Math.sin(angle) * reach)
  }
  context.stroke()
}

const shaking = (context: Context, wall: Wall, struck: number, time: number) => {
  const age = Math.max(0, time - struck)
  const grown = Math.min(1, age / crackTime)
  const jolt = (0.4 + grown * 0.8) * Math.sin(time * 45)
  const flash = Math.max(0, 1 - age / flashTime)
  const { x, y, w, h } = wall.platform
  context.save()
  context.translate(jolt, jolt * 0.3)
  context.shadowColor = inkOf('hollow').color
  context.shadowBlur = 6 + flash * 6
  context.strokeStyle = inkOf('hollow').color
  context.lineWidth = 1.5
  context.globalAlpha = 0.8
  context.strokeRect(x, y, w, h)
  context.fillStyle = '#FFF6E0'
  context.globalAlpha = flash * 0.35
  context.fillRect(x, y, w, h)
  context.globalAlpha = 0.8
  context.lineWidth = 1
  const edge = new Path2D()
  edge.rect(x - 2, y - 2, w + 4, h + 4)
  context.clip(edge)
  crack(context, wall, 0.4 + grown * 0.6)
  context.restore()
}

const scatter = (context: Context, item: Shatter, time: number) => {
  const age = time - item.at
  if (age < 0 || age > shardLife) return
  context.globalAlpha = 0.8 * (1 - age / shardLife) ** 1.3
  for (let index = 0; index < shardCount; index += 1) {
    const seed = item.x * 0.31 + item.y * 0.17 + index * 7.3
    const side = noise(seed) < 0.5 ? -1 : 1
    const vx = side * (25 + noise(seed + 1) * 70)
    const vy = -20 - noise(seed + 2) * 90
    const startX = item.x + noise(seed + 3) * item.w
    const startY = item.y + noise(seed + 4) * item.h
    const px = startX + vx * age
    const py = startY + vy * age + 0.5 * gravity * age * age
    const size = 2 + noise(seed + 5) * 3
    const turn = (noise(seed + 6) - 0.5) * 6 * age
    context.save()
    context.translate(px, py)
    context.rotate(turn)
    const shard = new Path2D()
    shard.moveTo(-size, -size * 0.4)
    shard.lineTo(size * 0.7, -size)
    shard.lineTo(size * 0.3, size)
    shard.closePath()
    context.fill(shard)
    context.stroke(shard)
    context.restore()
  }
}

export const drawWalls = (
  context: Context,
  frame: {
    walls: readonly Wall[]
    struck: readonly Shatter[]
    shards: readonly Shatter[]
    time: number
  },
) => {
  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (const wall of frame.walls) {
    if (wall.state !== 'struck') continue
    const hit = frame.struck.find(
      (item) => item.x === wall.platform.x && item.y === wall.platform.y,
    )
    shaking(context, wall, hit?.at ?? frame.time, frame.time)
  }
  context.strokeStyle = inkOf('hollow').color
  context.fillStyle = inkOf('hollow').color
  context.lineWidth = 1
  context.shadowColor = inkOf('hollow').color
  context.shadowBlur = 3
  for (const item of frame.shards) scatter(context, item, frame.time)
  context.restore()
}
