import { inkOf } from '@/core/ink'
import type { Game, Platform } from '@/core/types'
import { effectTimes, type Effects } from './effects'
import { litBy } from './lit'

type Context = CanvasRenderingContext2D

const revealLength = 1.4

export const drawStains = (context: Context, fx: Effects, time: number) => {
  context.save()
  context.lineCap = 'round'
  context.strokeStyle = '#8A8A92'
  context.lineWidth = 2.6
  for (const stain of fx.stains.values()) {
    if (stain.count < 2) continue
    const fade = 1 - (time - stain.last) / effectTimes.stainLife
    if (fade <= 0 || fade > 1) continue
    context.globalAlpha = Math.min(0.2, (stain.count - 1) * 0.04) * fade
    const path = new Path2D()
    path.moveTo(stain.x1, stain.y1)
    path.lineTo(stain.x2, stain.y2)
    context.stroke(path)
  }
  context.restore()
}

const drawDrops = (context: Context, fx: Effects, game: Game) => {
  for (const drop of fx.drops) {
    const light = 0.22 + litBy(drop, game.waves, game.time) * 0.78
    if (drop.landed < 0) {
      context.globalAlpha = light
      const streak = new Path2D()
      streak.moveTo(drop.x, drop.y - Math.min(14, drop.vy * 0.02))
      streak.lineTo(drop.x, drop.y)
      context.stroke(streak)
      continue
    }
    const age = (game.time - drop.landed) / effectTimes.ringLife
    if (age < 0 || age > 1) continue
    context.globalAlpha = (1 - age) * light
    const ring = new Path2D()
    ring.ellipse(drop.x, drop.floor, 2 + age * 12, 1 + age * 2.5, 0, 0, Math.PI * 2)
    context.stroke(ring)
  }
}

const drawSparks = (context: Context, fx: Effects, time: number) => {
  context.fillStyle = '#E6DDFF'
  for (const spark of fx.sparks) {
    const age = (time - spark.born) / effectTimes.sparkLife
    if (age < 0 || age > 1) continue
    context.globalAlpha = (1 - age) * 0.9
    const dot = new Path2D()
    dot.arc(spark.x, spark.y, 1.2 + (1 - age), 0, Math.PI * 2)
    context.fill(dot)
  }
}

const drawArcs = (context: Context, fx: Effects, time: number) => {
  context.lineWidth = 1.6
  for (const arc of fx.arcs) {
    const age = (time - arc.born) / effectTimes.arcLife
    if (age < 0 || age > 1) continue
    const radius = 8 + age * 18
    const facing = arc.side === 1 ? Math.PI : 0
    context.globalAlpha = (1 - age) * 0.8
    const curve = new Path2D()
    curve.arc(arc.x, arc.y, radius, facing - 1.1, facing + 1.1)
    context.stroke(curve)
  }
}

export const drawTrails = (context: Context, fx: Effects, game: Game) => {
  context.save()
  context.strokeStyle = '#DDE6F0'
  context.lineWidth = 1.2
  context.lineCap = 'round'
  drawDrops(context, fx, game)
  context.strokeStyle = inkOf('stone').color
  drawArcs(context, fx, game.time)
  drawSparks(context, fx, game.time)
  context.restore()
}

const outline = (context: Context, platform: Platform) => {
  context.strokeRect(platform.x, platform.y, platform.w, Math.min(platform.h, 400))
}

export const drawReveal = (context: Context, fx: Effects, game: Game) => {
  const age = game.time - fx.reveal
  if (age < 0 || age > revealLength) return
  context.save()
  context.globalCompositeOperation = 'lighter'
  context.strokeStyle = inkOf('exit').color
  context.lineWidth = 2
  context.globalAlpha = Math.sin((age / revealLength) * Math.PI) * 0.75
  for (const platform of game.level.platforms) {
    if (platform.mat !== 'hazard' && platform.w < game.level.width) outline(context, platform)
  }
  context.restore()
}
