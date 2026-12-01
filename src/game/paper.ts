import { noise } from '@/core/geometry'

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

interface Paper {
  draw: (context: Context, width: number, height: number) => void
}

export const createPaper = (): Paper => {
  let grain: CanvasPattern | null | undefined
  return {
    draw: (context, width, height) => {
      if (grain === undefined) {
        const texture = makeGrain()
        grain = texture === undefined ? null : context.createPattern(texture, 'repeat')
      }
      context.save()
      if (grain !== null) {
        const flicker = Math.floor(performance.now() / 83)
        const shiftX = Math.floor(noise(flicker) * grainSize)
        const shiftY = Math.floor(noise(flicker + 0.5) * grainSize)
        context.globalAlpha = 0.035
        context.fillStyle = grain
        context.translate(-shiftX, -shiftY)
        context.fillRect(shiftX, shiftY, width, height)
        context.translate(shiftX, shiftY)
      }
      const radius = Math.hypot(width, height) / 2
      const vignette = context.createRadialGradient(
        width / 2,
        height / 2,
        radius * 0.45,
        width / 2,
        height / 2,
        radius,
      )
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)')
      vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)')
      context.globalAlpha = 1
      context.fillStyle = vignette
      context.fillRect(0, 0, width, height)
      context.restore()
    },
  }
}
