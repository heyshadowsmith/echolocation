import { inkOf } from '@/core/ink'
import { inkLook, waveRings, type InkLook } from '@/core/ink-look'
import { tuning } from '@/core/tuning'
import type { Stroke, Wave } from '@/core/types'
import type { Camera } from './camera'

type Context = CanvasRenderingContext2D

interface Segment {
  x1: number
  y1: number
  x2: number
  y2: number
}

const margin = 80

const inView = (stroke: Stroke, camera: Camera): boolean => {
  const right = camera.x + camera.width / camera.scale
  const bottom = camera.y + camera.height / camera.scale
  const left = Math.min(stroke.x1, stroke.x2)
  const top = Math.min(stroke.y1, stroke.y2)
  return (
    left < right + margin &&
    Math.max(stroke.x1, stroke.x2) > camera.x - margin &&
    top < bottom + margin &&
    Math.max(stroke.y1, stroke.y2) > camera.y - margin
  )
}

const segmentOf = (stroke: Stroke, look: InkLook): Segment => {
  const mx = (stroke.x1 + stroke.x2) / 2
  const my = (stroke.y1 + stroke.y2) / 2
  const j = look.jitter
  return {
    x1: mx + (stroke.x1 - mx) * look.grow + j * 0.6,
    y1: my + (stroke.y1 - my) * look.grow + j,
    x2: mx + (stroke.x2 - mx) * look.grow - j * 0.4,
    y2: my + (stroke.y2 - my) * look.grow + j * 0.8,
  }
}

const line = (segment: Segment): Path2D => {
  const path = new Path2D()
  path.moveTo(segment.x1, segment.y1)
  path.lineTo(segment.x2, segment.y2)
  return path
}

const dripPath = (stroke: Stroke, segment: Segment, look: InkLook): Path2D => {
  const along = stroke.seed / 0.4
  const x = segment.x1 + (segment.x2 - segment.x1) * along + stroke.nx * 0.8
  const y = segment.y1 + (segment.y2 - segment.y1) * along
  const path = new Path2D()
  path.moveTo(x, y)
  path.lineTo(x, y + look.drip)
  path.moveTo(x + 1.3, y + look.drip)
  path.arc(x, y + look.drip, 1.3, 0, Math.PI * 2)
  return path
}

const drawGlow = (context: Context, path: Path2D, look: InkLook) => {
  context.setLineDash([])
  context.globalAlpha = look.alpha * look.glow * 0.16
  context.lineWidth = look.width * 4.5
  context.stroke(path)
}

const drawCore = (context: Context, path: Path2D, look: InkLook) => {
  context.setLineDash(look.dash)
  context.globalAlpha = look.alpha
  context.lineWidth = look.width + look.flash * 1.6
  context.stroke(path)
  if (look.flash <= 0) return
  context.strokeStyle = '#FFFFFF'
  context.globalAlpha = look.flash * 0.85
  context.lineWidth = look.width * 0.7
  context.stroke(path)
}

const drawStroke = (context: Context, stroke: Stroke, time: number, lite: boolean) => {
  const look = inkLook(stroke, time)
  if (look === undefined) return
  const segment = segmentOf(stroke, look)
  const path = line(segment)
  const color = inkOf(stroke.mat).color
  context.strokeStyle = color
  if (!lite) drawGlow(context, path, look)
  drawCore(context, path, look)
  if (look.drip <= 0.5) return
  context.setLineDash([])
  context.strokeStyle = color
  context.fillStyle = color
  context.globalAlpha = look.alpha * 0.85
  context.lineWidth = Math.max(0.8, look.width * 0.6)
  const drip = dripPath(stroke, segment, look)
  context.stroke(drip)
  context.fill(drip)
}

export const drawInk = (
  context: Context,
  strokes: readonly Stroke[],
  time: number,
  view: { camera: Camera; lite: boolean },
) => {
  context.save()
  context.globalCompositeOperation = 'lighter'
  context.lineCap = 'round'
  for (const stroke of strokes) {
    if (inView(stroke, view.camera)) drawStroke(context, stroke, time, view.lite)
  }
  context.restore()
}

const strength: Readonly<Record<Wave['verb'], number>> = {
  footstep: 0.35,
  landing: 0.6,
  tap: 0.7,
  clap: 1,
  pebble: 0.55,
  chime: 0.8,
  roll: 0.4,
  flap: 0.45,
  cry: 1,
  crack: 0.5,
}

const colorOf = (verb: Wave['verb']): string => {
  if (verb === 'chime') return '0, 240, 255'
  return verb === 'cry' ? '255, 42, 75' : '245, 245, 245'
}

const band = (context: Context, wave: Wave, radius: number, alpha: number) => {
  const color = colorOf(wave.verb)
  const inner = Math.max(0, radius - 18)
  const gradient = context.createRadialGradient(wave.x, wave.y, inner, wave.x, wave.y, radius + 2)
  gradient.addColorStop(0, `rgba(${color}, 0)`)
  gradient.addColorStop(0.85, `rgba(${color}, ${alpha})`)
  gradient.addColorStop(1, `rgba(${color}, 0)`)
  const path = new Path2D()
  path.arc(wave.x, wave.y, radius + 2, 0, Math.PI * 2)
  context.fillStyle = gradient
  context.fill(path)
}

export const drawWaves = (context: Context, waves: readonly Wave[], time: number) => {
  context.save()
  context.globalCompositeOperation = 'lighter'
  for (const wave of waves) {
    const age = time - wave.born
    const power = strength[wave.verb]
    for (const ring of waveRings(age * tuning.waveSpeed, wave.radius)) {
      band(context, wave, ring.radius, ring.alpha * 0.32 * power)
    }
    if (age < 0.12) {
      const burst = new Path2D()
      burst.arc(wave.x, wave.y, 4 + age * 90, 0, Math.PI * 2)
      context.fillStyle = '#FFFFFF'
      context.globalAlpha = (1 - age / 0.12) * 0.45 * power
      context.fill(burst)
      context.globalAlpha = 1
    }
  }
  context.restore()
}
