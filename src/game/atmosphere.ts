import { noise } from '@/core/geometry'
import type { Wave } from '@/core/types'
import type { Camera } from './camera'
import { litBy } from './lit'

type Context = CanvasRenderingContext2D

const cell = 140

export const drawDust = (
  context: Context,
  view: { camera: Camera; lite: boolean },
  waves: readonly Wave[],
  time: number,
) => {
  const { camera } = view
  const left = Math.floor(camera.x / cell) - 1
  const top = Math.floor(camera.y / cell) - 1
  const across = Math.ceil(camera.width / camera.scale / cell) + 2
  const down = Math.ceil(camera.height / camera.scale / cell) + 2
  const perCell = view.lite ? 1 : 3
  context.save()
  context.fillStyle = '#F5F5F5'
  for (let column = left; column < left + across; column += 1) {
    for (let row = top; row < top + down; row += 1) {
      for (let index = 0; index < perCell; index += 1) {
        const seed = column * 92.7 + row * 31.3 + index * 7.1
        const x = (column + noise(seed)) * cell + Math.sin(time * 0.3 + seed) * 6
        const y = (row + noise(seed + 1)) * cell + Math.cos(time * 0.23 + seed) * 5
        const light = litBy({ x, y }, waves, time)
        context.globalAlpha = 0.05 + light * 0.75
        context.fillRect(x, y, 1.4 + light * 1.2, 1.4 + light * 1.2)
      }
    }
  }
  context.restore()
}

const smooth = (x: number, size: number, seed: number): number => {
  const at = x / size
  const left = Math.floor(at)
  const blend = (1 - Math.cos((at - left) * Math.PI)) / 2
  return noise(left + seed) * (1 - blend) + noise(left + 1 + seed) * blend
}

const ridgeHeight = (x: number, layer: number): number =>
  smooth(x, 220, layer * 17) * 130 + smooth(x, 55, layer * 5) * 28

const ridgeOf = (camera: Camera, layer: number, depth: number) => {
  const shift = camera.x * camera.scale * depth
  const base = camera.height * (0.45 + layer * 0.12)
  const points = Array.from({ length: Math.ceil((camera.width + 40) / 20) + 1 }, (_, index) => {
    const x = index * 20
    return { x, y: base - ridgeHeight(x + shift, layer) * camera.scale * 0.6, seed: x + shift }
  })
  return { base, points }
}

const inkRidge = (
  context: Context,
  points: readonly { x: number; y: number; seed: number }[],
  alpha: number,
) => {
  const line = new Path2D()
  for (const [index, point] of points.entries()) {
    const wobble = (noise(Math.round(point.seed / 20) * 3.7) - 0.5) * 1.6
    if (index === 0) line.moveTo(point.x, point.y + wobble)
    else line.lineTo(point.x, point.y + wobble)
  }
  context.strokeStyle = `rgba(205, 212, 232, ${alpha})`
  context.lineWidth = 1.1
  context.lineJoin = 'round'
  context.stroke(line)
}

export const drawFog = (context: Context, camera: Camera, light: number) => {
  if (light <= 0) return
  context.save()
  for (const [layer, depth] of [
    [1, 0.35],
    [2, 0.6],
  ] as const) {
    const { base, points } = ridgeOf(camera, layer, depth)
    const ridge = new Path2D()
    ridge.moveTo(0, camera.height)
    for (const point of points) ridge.lineTo(point.x, point.y)
    ridge.lineTo(camera.width, camera.height)
    ridge.closePath()
    const top = base - 160 * camera.scale * 0.6
    const haze = context.createLinearGradient(0, top, 0, camera.height)
    haze.addColorStop(0, `rgba(150, 160, 190, ${0.045 * light * (3 - layer)})`)
    haze.addColorStop(1, 'rgba(150, 160, 190, 0)')
    context.fillStyle = haze
    context.fill(ridge)
    inkRidge(context, points, 0.16 * light * (layer === 1 ? 0.7 : 1))
  }
  context.restore()
}

const shades = [
  [5, 5, 5],
  [5, 7, 14],
  [11, 6, 18],
] as const

const themeTints = {
  stone: [0, 0, 0],
  overgrown: [0, 7, 1],
  crystal: [2, 7, 14],
} as const

export const depthTint = (depth: number, theme: keyof typeof themeTints = 'stone'): string => {
  const progress = Math.min(1, Math.max(0, (depth - 1) / 11)) * (shades.length - 1)
  const low = shades[Math.floor(progress)] ?? shades[0]
  const high = shades[Math.min(shades.length - 1, Math.floor(progress) + 1)] ?? low
  const mix = progress - Math.floor(progress)
  const channel = (index: 0 | 1 | 2) =>
    Math.max(
      0,
      Math.round(low[index] + (high[index] - low[index]) * mix + themeTints[theme][index]),
    )
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`
}
