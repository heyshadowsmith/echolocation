import { noise } from '@/core/geometry'
import type { Remains, Rubble } from '../animator'
import { effectTimes } from '../effects'
import type { Ledge } from '@/core/types'

const { remainsLife, rubbleLife } = effectTimes
const droplets = 14

const splash = (context: CanvasRenderingContext2D, item: Remains, time: number) => {
  const age = (time - item.at) / remainsLife
  if (age < 0 || age > 1) return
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

const fall = (context: CanvasRenderingContext2D, item: Rubble, time: number) => {
  const age = (time - item.at) / rubbleLife
  if (age < 0 || age > 1) return
  const drop = age * age * 260
  context.globalAlpha = (1 - age) * 0.9
  context.beginPath()
  for (let index = 0; index < 9; index += 1) {
    const x = item.x + (index + 0.5) * (item.w / 9) + (noise(item.x + index) - 0.5) * 8
    const y = item.y + drop * (0.7 + noise(item.y + index * 3) * 0.6)
    context.moveTo(x, y)
    context.lineTo(x + 3, y + 2)
  }
  context.stroke()
}

const trembling = (context: CanvasRenderingContext2D, ledge: Ledge, time: number) => {
  const { platform } = ledge
  context.globalAlpha = 0.7
  context.beginPath()
  for (let index = 0; index < 5; index += 1) {
    const age = (time * 2.5 + index / 5) % 1
    const x = platform.x + (index + 0.5) * (platform.w / 5) + Math.sin(time * 40 + index) * 1.5
    const y = platform.y + platform.h + age * 22
    context.moveTo(x, y)
    context.lineTo(x, y + 2)
  }
  context.stroke()
}

export const drawRubble = (
  context: CanvasRenderingContext2D,
  frame: { rubble: readonly Rubble[]; ledges: readonly Ledge[]; time: number },
) => {
  context.save()
  context.strokeStyle = '#F5F5F5'
  context.lineWidth = 2
  context.lineCap = 'round'
  for (const item of frame.rubble) fall(context, item, frame.time)
  for (const ledge of frame.ledges) {
    if (ledge.state === 'cracking') trembling(context, ledge, frame.time)
  }
  context.restore()
}
