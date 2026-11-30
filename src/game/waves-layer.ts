import { waveRings } from '@/core/ink-look'
import { tuning } from '@/core/tuning'
import type { Wave } from '@/core/types'
import type { Style } from './styles'

type Context = CanvasRenderingContext2D

const strength: Readonly<Record<Wave['verb'], number>> = {
  footstep: 0.35,
  landing: 0.6,
  tap: 0.7,
  clap: 1,
  pebble: 0.55,
  chime: 0.8,
  roll: 0.4,
}

const rgb = (hex: string): string => {
  const value = Number.parseInt(hex.slice(1), 16)
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`
}

const colorOf = (wave: Wave, style: Style): string =>
  wave.verb === 'chime' ? style.colors.chime : style.figure

interface Ring {
  wave: Wave
  radius: number
  alpha: number
}

const band = (context: Context, ring: Ring, color: string) => {
  const { wave, radius } = ring
  const inner = Math.max(0, radius - 18)
  const gradient = context.createRadialGradient(wave.x, wave.y, inner, wave.x, wave.y, radius + 2)
  gradient.addColorStop(0, `rgba(${rgb(color)}, 0)`)
  gradient.addColorStop(0.85, `rgba(${rgb(color)}, ${ring.alpha})`)
  gradient.addColorStop(1, `rgba(${rgb(color)}, 0)`)
  const path = new Path2D()
  path.arc(wave.x, wave.y, radius + 2, 0, Math.PI * 2)
  context.fillStyle = gradient
  context.fill(path)
}

const outline = (context: Context, ring: Ring, color: string, dash: readonly number[]) => {
  const path = new Path2D()
  path.arc(ring.wave.x, ring.wave.y, ring.radius, 0, Math.PI * 2)
  context.setLineDash(dash)
  context.strokeStyle = color
  context.globalAlpha = Math.min(1, ring.alpha * 2.4)
  context.lineWidth = 1.4
  context.stroke(path)
  context.globalAlpha = 1
}

const drawRing = (context: Context, ring: Ring, style: Style) => {
  const color = colorOf(ring.wave, style)
  switch (style.waves) {
    case 'band': {
      band(context, ring, color)
      return
    }
    case 'wash': {
      band(context, { ...ring, alpha: ring.alpha * 0.6 }, color)
      return
    }
    case 'ring': {
      outline(context, ring, color, [])
      return
    }
    case 'dashed': {
      outline(context, ring, color, [6, 9])
    }
  }
}

const burst = (context: Context, wave: Wave, age: number, style: Style) => {
  const path = new Path2D()
  path.arc(wave.x, wave.y, 4 + age * 90, 0, Math.PI * 2)
  context.fillStyle = style.additive ? '#FFFFFF' : style.figure
  context.globalAlpha = (1 - age / 0.12) * 0.45 * strength[wave.verb]
  context.fill(path)
  context.globalAlpha = 1
}

export const drawWaves = (context: Context, waves: readonly Wave[], time: number, style: Style) => {
  context.save()
  context.globalCompositeOperation = style.additive ? 'lighter' : 'source-over'
  for (const wave of waves) {
    const age = time - wave.born
    const power = strength[wave.verb]
    for (const ring of waveRings(age * tuning.waveSpeed, wave.radius)) {
      drawRing(context, { wave, radius: ring.radius, alpha: ring.alpha * 0.32 * power }, style)
    }
    if (age < 0.12) burst(context, wave, age, style)
  }
  context.restore()
}
