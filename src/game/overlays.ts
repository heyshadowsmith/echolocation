import { noise } from '@/core/geometry'
import type { Overlay, Style } from './styles'

type Context = CanvasRenderingContext2D

const grainSize = 192

const makeGrain = (): HTMLCanvasElement | undefined => {
  const canvas = document.createElement('canvas')
  canvas.width = grainSize
  canvas.height = grainSize
  const context = canvas.getContext('2d')
  if (context === null) return undefined
  const image = context.createImageData(grainSize, grainSize)
  for (let index = 0; index < grainSize * grainSize; index += 1) {
    const fiber = noise(index * 0.73) * 0.7 + noise(Math.floor(index / 3) * 1.3) * 0.3
    const shade = Math.round(fiber * 120)
    image.data.set([shade, shade, shade, 255], index * 4)
  }
  context.putImageData(image, 0, 0)
  return canvas
}

interface Overlays {
  draw: (context: Context, size: { width: number; height: number }, style: Style) => void
}

const vignette = (context: Context, size: { width: number; height: number }, tint: string) => {
  const { width, height } = size
  const radius = Math.hypot(width, height) / 2
  const gradient = context.createRadialGradient(
    width / 2,
    height / 2,
    radius * 0.45,
    width / 2,
    height / 2,
    radius,
  )
  gradient.addColorStop(0, `rgba(${tint}, 0)`)
  gradient.addColorStop(1, `rgba(${tint}, 0.55)`)
  context.globalAlpha = 1
  context.fillStyle = gradient
  context.fillRect(0, 0, width, height)
}

const scanlines = (context: Context, size: { width: number; height: number }) => {
  context.globalAlpha = 0.12
  context.fillStyle = '#000000'
  for (let y = 0; y < size.height; y += 3) context.fillRect(0, y, size.width, 1)
}

const settings: Readonly<Record<Overlay, { grain: number; tint: string }>> = {
  paper: { grain: 0.03, tint: '0, 0, 0' },
  scanlines: { grain: 0, tint: '0, 0, 0' },
  dust: { grain: 0.05, tint: '0, 0, 0' },
  parchment: { grain: 0.09, tint: '120, 90, 50' },
  none: { grain: 0, tint: '0, 0, 0' },
}

export const createOverlays = (): Overlays => {
  let grain: CanvasPattern | null | undefined
  return {
    draw: (context, size, style) => {
      if (style.overlay === 'none') return
      if (grain === undefined) {
        const texture = makeGrain()
        grain = texture === undefined ? null : context.createPattern(texture, 'repeat')
      }
      const setting = settings[style.overlay]
      context.save()
      if (grain !== null && setting.grain > 0) {
        context.globalAlpha = setting.grain
        context.fillStyle = grain
        context.fillRect(0, 0, size.width, size.height)
      }
      if (style.overlay === 'scanlines') scanlines(context, size)
      vignette(context, size, setting.tint)
      context.restore()
    },
  }
}
