import { inkLook, type InkLook } from '@/core/ink-look'
import type { Stroke } from '@/core/types'
import type { Camera } from './camera'
import type { Style } from './styles'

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

interface Brush {
  style: Style
  color: string
}

const drawGlow = (context: Context, path: Path2D, look: InkLook, brush: Brush) => {
  if (brush.style.glow <= 0) return
  context.setLineDash([])
  context.globalAlpha = look.alpha * look.glow * 0.16 * brush.style.glow
  context.lineWidth = look.width * 4.5 * brush.style.width
  context.stroke(path)
}

const strand = (segment: Segment, offset: number): Path2D =>
  line({
    x1: segment.x1 + offset * 0.7,
    y1: segment.y1 + offset,
    x2: segment.x2 - offset * 0.5,
    y2: segment.y2 + offset * 0.8,
  })

const drawCore = (context: Context, segment: Segment, look: InkLook, brush: Brush) => {
  const { style } = brush
  context.setLineDash(look.dash)
  context.globalAlpha = style.strands > 1 ? look.alpha * 0.6 : look.alpha
  context.lineWidth = (look.width + look.flash * 1.6) * style.width
  for (let index = 0; index < style.strands; index += 1) {
    context.stroke(strand(segment, (index - (style.strands - 1) / 2) * 1.1))
  }
  if (look.flash <= 0) return
  context.strokeStyle = style.additive ? '#FFFFFF' : style.figure
  context.globalAlpha = look.flash * 0.85
  context.lineWidth = look.width * 0.7 * style.width
  context.stroke(line(segment))
}

const drawStroke = (context: Context, stroke: Stroke, time: number, style: Style) => {
  const look = inkLook(stroke, time)
  if (look === undefined) return
  const segment = segmentOf(stroke, look)
  const brush: Brush = { style, color: style.colors[stroke.mat] }
  context.strokeStyle = brush.color
  drawGlow(context, line(segment), look, brush)
  drawCore(context, segment, look, brush)
  if (look.drip <= 0.5) return
  context.setLineDash([])
  context.strokeStyle = brush.color
  context.fillStyle = brush.color
  context.globalAlpha = look.alpha * 0.85
  context.lineWidth = Math.max(0.8, look.width * 0.6) * style.width
  const drip = dripPath(stroke, segment, look)
  context.stroke(drip)
  context.fill(drip)
}

export const drawInk = (
  context: Context,
  strokes: readonly Stroke[],
  time: number,
  view: { camera: Camera; style: Style },
) => {
  context.save()
  context.globalCompositeOperation = view.style.additive ? 'lighter' : 'source-over'
  context.lineCap = 'round'
  for (const stroke of strokes) {
    if (inView(stroke, view.camera)) drawStroke(context, stroke, time, view.style)
  }
  context.restore()
}
