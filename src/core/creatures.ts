import { answer, type DomainCore } from './contract/creatures/creatures.generated'
import { tuning } from './tuning'

const eyeFactor = (kind: 'eye' | 'nest' | 'hatchling'): number => {
  if (kind === 'nest') return tuning.nestSpeed
  return kind === 'hatchling' ? tuning.hatchlingSpeed : 1
}

const along = (from: number, target: number, stride: number) => {
  const gap = target - from
  return {
    near: Math.abs(gap) <= stride,
    at: from + Math.sign(gap) * stride,
    dir: gap > 0 ? 1 : -1,
  }
}

const bounce = (next: number, dir: number, floor: { low: number; high: number }) => {
  if (next <= floor.low) return { x: floor.low, dir: 1 }
  if (next >= floor.high) return { x: floor.high, dir: -1 }
  return { x: next, dir }
}

export const creatures = {
  move_hunter: ({ mode, x, w, min_x, max_x, dir, target_x, timer, dt }) => {
    if (mode === 'patrol') {
      const next = x + dir * tuning.hunterPatrolSpeed * dt
      if (next <= min_x) return answer('patrol_step', { x: min_x, dir: 1 })
      if (next + w >= max_x) return answer('patrol_step', { x: max_x - w, dir: -1 })
      return answer('patrol_step', { x: next, dir })
    }
    if (mode === 'charge') {
      const step = along(x, target_x, tuning.hunterChargeSpeed * dt)
      return step.near
        ? answer('arrival', { x: target_x, timer: tuning.hunterSearchTime })
        : answer('charge_step', { x: step.at, dir: step.dir })
    }
    return timer > dt ? answer('search_step', { timer: timer - dt }) : answer('calm', { x })
  },

  alert_hunter: ({ w, min_x, max_x, target_x }) =>
    answer('charge_order', { target_x: Math.min(max_x - w, Math.max(min_x, target_x - w / 2)) }),

  roll_eye: ({ kind, x, radius, dir, min_x, max_x, clatter, dt }) => {
    const next = x + dir * tuning.eyeSpeed * eyeFactor(kind) * dt
    const bounced = bounce(next, dir, { low: min_x + radius, high: max_x - radius })
    const remaining = clatter - dt
    const clatters = remaining <= 0
    return answer('rolled', {
      ...bounced,
      clatter: clatters ? tuning.eyeClatter : remaining,
      clatters,
    })
  },

  move_spider: ({ mode, y, dir, min_y, max_y, target_y, timer, dt }) => {
    if (mode === 'crawl') {
      const next = y + dir * tuning.spiderCrawl * dt
      if (next <= min_y) return answer('crawl_step', { y: min_y, dir: 1 })
      if (next >= max_y) return answer('crawl_step', { y: max_y, dir: -1 })
      return answer('crawl_step', { y: next, dir })
    }
    if (mode === 'rush') {
      const step = along(y, target_y, tuning.spiderRush * dt)
      return step.near
        ? answer('lurk', { y: target_y, timer: tuning.spiderWait })
        : answer('rush_step', { y: step.at, dir: step.dir })
    }
    return timer > dt ? answer('wait_step', { timer: timer - dt }) : answer('resume', { y })
  },

  alert_spider: ({ min_y, max_y, target_y }) =>
    answer('rush_order', { target_y: Math.min(max_y, Math.max(min_y, target_y)) }),

  touch_creature: ({ creature, mode }) =>
    creature === 'hunter' && mode === 'patrol'
      ? answer('harmless', { creature })
      : answer('deadly', { creature }),

  hit_creature: ({ creature }) =>
    creature === 'nest'
      ? answer('hatched', { young: 2, radius: 7, speed: tuning.hatchlingSpeed })
      : answer('slain', { creature }),
} satisfies DomainCore
