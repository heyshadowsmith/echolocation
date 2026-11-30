import { noise } from '@/core/geometry'
import { remainsLife, type Remains } from '../animator'

const droplets = 14

const splash = (context: CanvasRenderingContext2D, item: Remains, time: number) => {
  const age = (time - item.at) / remainsLife
  const reach = (item.creature === 'hunter' ? 46 : 30) * (1 - (1 - age) ** 3)
  context.globalAlpha = (1 - age) ** 1.5
  context.strokeStyle = '#FF2A4B'
  context.lineWidth = 2.2
  context.beginPath()
  for (let index = 0; index < droplets; index += 1) {
    const angle = (index / droplets) * Math.PI * 2 + noise(item.x + index) * 0.6
    const length = reach * (0.55 + noise(item.y + index * 7) * 0.45)
    const inner = length * 0.45
    context.moveTo(item.x + Math.cos(angle) * inner, item.y + Math.sin(angle) * inner)
    context.lineTo(item.x + Math.cos(angle) * length, item.y + Math.sin(angle) * length)
  }
  context.stroke()
  context.beginPath()
  context.arc(item.x, item.y, reach * 0.3, 0, Math.PI * 2)
  context.stroke()
}

export const drawRemains = (
  context: CanvasRenderingContext2D,
  remains: readonly Remains[],
  time: number,
) => {
  context.save()
  for (const item of remains) splash(context, item, time)
  context.restore()
}
