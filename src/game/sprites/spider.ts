import { inkOf } from '@/core/ink'
import { spiderCenter } from '@/core/spiders'
import { tuning } from '@/core/tuning'
import type { Spider } from '@/core/types'

type Context = CanvasRenderingContext2D

const spreads = [-1, -0.68, -0.38, -0.12, 0.12, 0.38, 0.68, 1] as const

const legs = (path: Path2D, spider: Spider) => {
  const wall = -9
  const phase = spider.y / 4
  for (const [index, spread] of spreads.entries()) {
    const step = Math.sin(phase + index * 1.9) * 2
    const knee = { x: 5 + (1 - Math.abs(spread)) * 2, y: spread * 10 + step * 0.4 }
    const tip = { x: wall, y: spread * 15 + step }
    path.moveTo(1, spread * 3)
    path.lineTo(knee.x, knee.y)
    path.lineTo(tip.x, tip.y)
  }
}

const body = (spider: Spider): Path2D => {
  const path = new Path2D()
  const ahead = spider.dir
  path.ellipse(1, -ahead * 3, 4, 5.5, 0, 0, Math.PI * 2)
  path.moveTo(4, ahead * 5)
  path.arc(1, ahead * 5, 3, 0, Math.PI * 2)
  legs(path, spider)
  path.moveTo(0, ahead * 8)
  path.lineTo(-1.5, ahead * 10.5)
  path.moveTo(2, ahead * 8)
  path.lineTo(3.5, ahead * 10.5)
  return path
}

export const drawSpider = (context: Context, spider: Spider) => {
  const alert = spider.mode !== 'crawl'
  const seen = spider.mode === 'rush' ? 1 : spider.revealed / tuning.hunterRevealTime
  if (seen <= 0) return
  const center = spiderCenter(spider)
  context.save()
  context.translate(center.x, center.y)
  context.scale(spider.side, 1)
  context.lineWidth = 1.4
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.globalAlpha = seen
  context.strokeStyle = inkOf(alert ? 'hazard' : 'stone').color
  context.stroke(body(spider))
  context.restore()
}
