import type { Hunter } from '@/core/types'

type Context = CanvasRenderingContext2D

interface Look {
  alert: boolean
  time: number
  shake: number
  breathe: number
}

const legOffsets = [
  [-12, 0],
  [-6, Math.PI],
  [5, Math.PI / 2],
  [11, (Math.PI * 3) / 2],
] as const

const legs = (path: Path2D, hunter: Hunter, look: Look) => {
  const phase = hunter.x / 6
  for (const [hip, offset] of legOffsets) {
    const swing = Math.sin(phase + offset)
    path.moveTo(hip, -17 + look.breathe)
    path.lineTo(hip - 3 + swing * 3, -9 - Math.abs(swing) * 2)
    path.lineTo(hip + swing * 5, 0)
  }
}

const curvePoint = (t: number, breathe: number) => ({
  x: (1 - t) ** 2 * -17 + 2 * (1 - t) * t * -6 + t * t * 10,
  y: (1 - t) ** 2 * -17 + 2 * (1 - t) * t * (-40 + breathe) + t * t * -26,
})

const body = (path: Path2D, look: Look) => {
  path.moveTo(-17, -17 + look.breathe)
  path.quadraticCurveTo(-6, -40 + look.breathe, 10, -26)
  path.moveTo(-17, -17 + look.breathe)
  path.quadraticCurveTo(-3, -11, 10, -20)
  for (const [index, t] of [0.18, 0.32, 0.46, 0.6, 0.74].entries()) {
    const point = curvePoint(t, look.breathe)
    const length = index % 2 === 0 ? 5 : 3
    path.moveTo(point.x - 1.5, point.y + 1)
    path.lineTo(point.x - 2.5, point.y - length + look.shake)
    path.lineTo(point.x + 1.5, point.y + 0.5)
  }
}

const head = (path: Path2D, look: Look) => {
  const open = look.alert ? 6 : 1.2
  path.moveTo(9, -27)
  path.quadraticCurveTo(15, -30, 23, -22 + look.shake)
  path.lineTo(17, -20.5 + look.shake * 0.5)
  path.moveTo(10, -20)
  path.lineTo(21, -19 + open)
  path.lineTo(14, -16 + open * 0.4)
  if (!look.alert) return
  for (const x of [13, 16, 19]) {
    path.moveTo(x, -22.5 + look.shake * 0.5)
    path.lineTo(x + 1, -20)
    path.moveTo(x, -19 + open * 0.8)
    path.lineTo(x + 1, -21 + open * 0.8)
  }
}

const ears = (path: Path2D, hunter: Hunter, look: Look) => {
  const twitch = Math.sin(look.time * 2.3 + hunter.x * 0.05) * 0.15
  const flare = look.alert ? 1 : 0.35 + twitch
  for (const [base, spread] of [
    [7, -1],
    [12, 1],
  ] as const) {
    const tip = { x: base + spread * 3 + flare * 6, y: -48 + (1 - flare) * 8 }
    const edge = { x: base + spread * 9 + flare * 3, y: -40 + (1 - flare) * 4 }
    path.moveTo(base, -28)
    path.lineTo(tip.x, tip.y)
    path.lineTo(edge.x, edge.y)
    path.closePath()
    path.moveTo(base, -28)
    path.lineTo((tip.x + edge.x) / 2, (tip.y + edge.y) / 2)
  }
}

const listening = (context: Context) => {
  for (const ring of [1, 2]) {
    const path = new Path2D()
    path.arc(14, -44, ring * 6, -2.4, -0.7)
    context.globalAlpha *= 0.6
    context.stroke(path)
  }
}

export const hunterPath = (hunter: Hunter, time: number): Path2D => {
  const alert = hunter.mode !== 'patrol'
  const look: Look = {
    alert,
    time,
    shake: alert ? Math.sin(time * 45) * 0.9 : 0,
    breathe: Math.sin(time * 3 + hunter.x * 0.01) * 0.8,
  }
  const path = new Path2D()
  legs(path, hunter, look)
  body(path, look)
  head(path, look)
  ears(path, hunter, look)
  return path
}

export const placeHunter = (context: Context, hunter: Hunter) => {
  context.translate(hunter.x + hunter.w / 2, hunter.y + hunter.h)
  context.scale(hunter.dir, 1)
}

export const drawHunter = (context: Context, hunter: Hunter, time: number) => {
  context.save()
  placeHunter(context, hunter)
  context.lineWidth = 1.7
  context.lineJoin = 'round'
  context.stroke(hunterPath(hunter, time))
  if (hunter.mode !== 'patrol') listening(context)
  context.restore()
}
