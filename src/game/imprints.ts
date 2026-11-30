import { inkOf } from '@/core/ink'
import { imprintLook, type InkLook } from '@/core/ink-look'
import type { Imprint } from '@/core/types'
import { hunterPath, placeHunter } from './sprites/hunter'

type Context = CanvasRenderingContext2D

const splashTime = 0.35
const rippleReach = 80

const splash = (context: Context, age: number) => {
  const fade = 1 - age / splashTime
  if (fade <= 0) return
  const path = new Path2D()
  const reach = 22 + age * 70
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2 + index * 0.37
    const inner = reach - 6 - (index % 3) * 3
    path.moveTo(Math.cos(angle) * inner, -22 + Math.sin(angle) * inner)
    path.lineTo(Math.cos(angle) * reach, -22 + Math.sin(angle) * reach)
  }
  context.globalAlpha = fade * 0.9
  context.lineWidth = 1.4
  context.stroke(path)
}

const ripple = (context: Context, age: number) => {
  const radius = 14 + age * 170
  if (radius > rippleReach) return
  const path = new Path2D()
  path.arc(0, -22, radius, 0, Math.PI * 2)
  context.globalAlpha = (1 - radius / rippleReach) * 0.55
  context.lineWidth = 1.2
  context.stroke(path)
}

const paint = (context: Context, path: Path2D, look: InkLook) => {
  context.setLineDash([])
  context.globalAlpha = look.alpha * look.glow * 0.3
  context.lineWidth = 6
  context.stroke(path)
  context.setLineDash(look.dash)
  context.globalAlpha = look.alpha
  context.lineWidth = 1.7 + look.flash * 1.6
  context.stroke(path)
  if (look.flash <= 0) return
  context.strokeStyle = '#FFFFFF'
  context.globalAlpha = look.flash * 0.9
  context.lineWidth = 1.1
  context.stroke(path)
}

const drawImprint = (context: Context, imprint: Imprint, time: number) => {
  const look = imprintLook(imprint.born, time)
  if (look === undefined) return
  const { hunter } = imprint
  const color = inkOf(hunter.mode === 'patrol' ? 'stone' : 'hazard').color
  const age = time - imprint.born
  context.save()
  placeHunter(context, hunter)
  context.translate(look.jitter * 0.5, look.jitter * 0.3)
  context.strokeStyle = color
  context.lineJoin = 'round'
  context.lineCap = 'round'
  paint(context, hunterPath(hunter, imprint.born), look)
  context.setLineDash([])
  context.strokeStyle = color
  splash(context, age)
  ripple(context, age)
  context.restore()
}

export const drawImprints = (context: Context, imprints: readonly Imprint[], time: number) => {
  context.save()
  context.globalCompositeOperation = 'lighter'
  for (const imprint of imprints) drawImprint(context, imprint, time)
  context.restore()
}
