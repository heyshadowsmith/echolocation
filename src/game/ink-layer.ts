import { inkOf } from '@/core/ink'
import { inkLook, waveRings, type InkLook } from '@/core/ink-look'
import { tuning } from '@/core/tuning'
import type { Platform, Point, SoundVerb, Stroke, Wave } from '@/core/types'
import type { Camera } from './camera'
import { wavePath } from './wave-shape'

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

const tints: Partial<Record<SoundVerb, string>> = {
  clap: '#FFF0D2',
  chime: '#C8FBFF',
  landing: '#D4D4D8',
  crack: '#D9D2C8',
  flap: '#E6DDFF',
  cry: '#FF9AA8',
  roll: '#E9E4F2',
}

const colorOf = (stroke: Stroke): string =>
  stroke.mat === 'stone' && stroke.verb !== undefined
    ? (tints[stroke.verb] ?? inkOf('stone').color)
    : inkOf(stroke.mat).color

const bloomLength = 0.5

const drawBloom = (context: Context, path: Path2D, look: InkLook, age: number) => {
  if (age >= bloomLength) return
  context.setLineDash([])
  context.globalAlpha = (1 - age / bloomLength) ** 2 * 0.3 * look.alpha
  context.lineWidth = look.width * 7
  context.stroke(path)
}

const nearness = (stroke: Stroke, focus: Point): number => {
  const gap = Math.hypot(
    (stroke.x1 + stroke.x2) / 2 - focus.x,
    (stroke.y1 + stroke.y2) / 2 - focus.y,
  )
  return Math.min(1, Math.max(0.35, 1 - (gap - 260) / 700))
}

interface InkView {
  camera: Camera
  lite: boolean
  focus: Point
  weight: number
}

const drawStroke = (context: Context, stroke: Stroke, time: number, view: InkView) => {
  const plain = inkLook(stroke, time)
  if (plain === undefined) return
  const near = view.weight > 1 ? 1 : nearness(stroke, view.focus)
  const thick = Math.max(1, view.weight * 0.8)
  const look = {
    ...plain,
    alpha: plain.alpha * near,
    width: plain.width * (0.7 + near * 0.3) * thick,
  }
  const segment = segmentOf(stroke, look)
  const path = line(segment)
  const color = colorOf(stroke)
  context.strokeStyle = color
  drawBloom(context, path, look, time - stroke.born)
  if (!view.lite) drawGlow(context, path, look)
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
  view: InkView,
) => {
  context.save()
  context.globalCompositeOperation = 'lighter'
  context.lineCap = 'round'
  for (const stroke of strokes) {
    if (inView(stroke, view.camera)) drawStroke(context, stroke, time, view)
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

const waveColor = (verb: Wave['verb']): string => {
  if (verb === 'chime') return '0, 240, 255'
  return verb === 'cry' ? '255, 42, 75' : '245, 245, 245'
}

interface WaveFrame {
  platforms: readonly Platform[]
  rays: number
}

const band = (
  context: Context,
  wave: Wave,
  ring: { radius: number; alpha: number },
  frame: WaveFrame,
) => {
  const { radius, alpha } = ring
  const color = waveColor(wave.verb)
  const inner = Math.max(0, radius - 18)
  const gradient = context.createRadialGradient(wave.x, wave.y, inner, wave.x, wave.y, radius + 2)
  gradient.addColorStop(0, `rgba(${color}, 0)`)
  gradient.addColorStop(0.85, `rgba(${color}, ${alpha})`)
  gradient.addColorStop(1, `rgba(${color}, 0)`)
  context.fillStyle = gradient
  context.fill(wavePath(wave, radius + 2, frame))
}

export const drawWaves = (
  context: Context,
  waves: readonly Wave[],
  time: number,
  frame: WaveFrame,
) => {
  context.save()
  context.globalCompositeOperation = 'lighter'
  for (const wave of waves) {
    const age = time - wave.born
    const power = strength[wave.verb]
    for (const ring of waveRings(age * tuning.waveSpeed, wave.radius)) {
      band(context, wave, { radius: ring.radius, alpha: ring.alpha * 0.32 * power }, frame)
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
