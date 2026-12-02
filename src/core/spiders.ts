import { runOperation, type OperationResult } from './contracts/creatures/creatures.generated'
import { revealAfter, revealTime } from './acts'
import { creatures } from './creatures'
import { tunings } from './creatures.tunings'
import { faultOf, type Judged } from './faults'
import { touchedByWave } from './hunters'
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

export const alertSpider = (spider: Spider, target: Point): Judged<Spider> => {
  const result = runOperation(creatures, 'alert_spider', {
    y: spider.y,
    min_y: spider.minY,
    max_y: spider.maxY,
    target_y: target.y,
  })
  if (!result.ok) return { value: spider, faults: [faultOf('alert_spider', result.failures)] }
  return {
    value: {
      ...spider,
      mode: 'rush',
      targetY: result.value.target_y,
      revealed: revealTime,
    },
    faults: [],
  }
}

type SpiderAnswer = Extract<OperationResult<'move_spider'>, { ok: true }>

const follow = (spider: Spider, result: SpiderAnswer): Spider => {
  switch (result.output) {
    case 'crawl_step':
    case 'rush_step': {
      return { ...spider, y: result.value.y, dir: result.value.dir === 1 ? 1 : -1 }
    }
    case 'lurk': {
      return { ...spider, y: result.value.y, mode: 'wait', timer: result.value.timer }
    }
    case 'wait_step': {
      return { ...spider, timer: result.value.timer }
    }
    case 'resume': {
      return { ...spider, timer: 0, mode: 'crawl' }
    }
  }
}

const moveSpider = (spider: Spider, dt: number): Judged<Spider> => {
  const result = runOperation(creatures, 'move_spider', {
    mode: spider.mode,
    y: spider.y,
    dir: spider.dir,
    min_y: spider.minY,
    max_y: spider.maxY,
    target_y: spider.targetY,
    stride: tunings.spider.rush * dt,
    timer: spider.timer,
    dt,
  })
  return result.ok
    ? { value: follow(spider, result), faults: [] }
    : { value: spider, faults: [faultOf('move_spider', result.failures)] }
}

export const stepSpider = (
  spider: Spider,
  waves: readonly Wave[],
  time: number,
  dt: number,
): Judged<Spider> => {
  const moved = moveSpider(spider, dt)
  const touched = touchedByWave(spiderCenter(moved.value), waves, time, dt)
  const shown = revealAfter(touched, moved.value.revealed, dt)
  return {
    value: { ...moved.value, revealed: shown.value },
    faults: [...moved.faults, ...shown.faults],
  }
}
