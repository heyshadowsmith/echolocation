import { clamp } from './geometry'
import { touchedByWave } from './hunters'
import { tuning } from './tuning'
import type { Box, Point, Spider, SpiderSpot, Wave } from './types'

const size = 9

export const createSpider = (spot: SpiderSpot): Spider => ({
  ...spot,
  dir: 1,
  mode: 'crawl',
  targetY: spot.y,
  timer: 0,
  revealed: 0,
})

export const spiderCenter = (spider: Spider): Point => ({
  x: spider.x + spider.side * size,
  y: spider.y,
})

export const spiderBox = (spider: Spider): Box => {
  const center = spiderCenter(spider)
  return { x: center.x - size, y: center.y - size, w: size * 2, h: size * 2 }
}

export const alertSpider = (spider: Spider, target: Point): Spider => ({
  ...spider,
  mode: 'rush',
  targetY: clamp(target.y, spider.minY, spider.maxY),
  revealed: tuning.hunterRevealTime,
})

const crawl = (spider: Spider, dt: number): Spider => {
  const y = spider.y + spider.dir * tuning.spiderCrawl * dt
  if (y <= spider.minY) return { ...spider, y: spider.minY, dir: 1 }
  if (y >= spider.maxY) return { ...spider, y: spider.maxY, dir: -1 }
  return { ...spider, y }
}

const rush = (spider: Spider, dt: number): Spider => {
  const gap = spider.targetY - spider.y
  const stride = tuning.spiderRush * dt
  if (Math.abs(gap) <= stride) {
    return { ...spider, y: spider.targetY, mode: 'wait', timer: tuning.spiderWait }
  }
  return { ...spider, y: spider.y + Math.sign(gap) * stride, dir: gap > 0 ? 1 : -1 }
}

const wait = (spider: Spider, dt: number): Spider => {
  const timer = spider.timer - dt
  return timer > 0 ? { ...spider, timer } : { ...spider, timer: 0, mode: 'crawl' }
}

const moveSpider = (spider: Spider, dt: number): Spider => {
  switch (spider.mode) {
    case 'crawl': {
      return crawl(spider, dt)
    }
    case 'rush': {
      return rush(spider, dt)
    }
    case 'wait': {
      return wait(spider, dt)
    }
  }
}

export const stepSpider = (
  spider: Spider,
  waves: readonly Wave[],
  time: number,
  dt: number,
): Spider => {
  const moved = moveSpider(spider, dt)
  const touched = touchedByWave(spiderCenter(moved), waves, time, dt)
  return {
    ...moved,
    revealed: touched ? tuning.hunterRevealTime : Math.max(0, moved.revealed - dt),
  }
}
