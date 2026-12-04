import { noise } from '@/core/geometry'
import { effectTimes, type Bolt } from '../effects'

type Context = CanvasRenderingContext2D

const reach = 420
const steps = 9
const sway = 46

const boltPath = (bolt: Bolt, flicker: number): Path2D => {
  const path = new Path2D()
  path.moveTo(bolt.x, bolt.y)
  for (let step = 1; step <= steps; step += 1) {
    const share = step / steps
    const jag = (noise(bolt.x * 0.13 + step * 3.7 + flicker) - 0.5) * sway
    path.lineTo(bolt.x + jag * (1 - share * 0.4), bolt.y - reach * share)
  }
  return path
}

export const drawBolts = (context: Context, bolts: readonly Bolt[], time: number) => {
  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (const bolt of bolts) {
    const age = (time - bolt.born) / effectTimes.boltLife
    if (age < 0 || age > 1) continue
    const flicker = Math.floor(age * 4)
    const path = boltPath(bolt, flicker)
    context.globalAlpha = (1 - age) * 0.5
    context.strokeStyle = '#8FD4FF'
    context.lineWidth = 7
    context.stroke(path)
    context.globalAlpha = 1 - age
    context.strokeStyle = '#EAF7FF'
    context.lineWidth = 2.2
    context.stroke(path)
  }
  context.restore()
}
