import { answer, choose, type DomainCore } from './contracts/creatures/creatures.generated'
import { tunings } from './creatures.tunings'
const { eye } = tunings

const eyeFactor = (kind: 'eye' | 'nest' | 'hatchling'): number => {
  if (kind === 'nest') return eye.nestPace
  return kind === 'hatchling' ? eye.hatchlingPace : 1
}

const toward = (from: number, target: number, stride: number) => {
  const gap = target - from
  return { at: from + Math.sign(gap) * stride, dir: gap > 0 ? 1 : -1 }
}

const bounce = (next: number, dir: number, floor: { low: number; high: number }) => {
  if (next <= floor.low) return { x: floor.low, dir: 1 }
  if (next >= floor.high) return { x: floor.high, dir: -1 }
  return { x: next, dir }
}

export const creatures = {
  move_hunter: (input) => {
    const { x, w, min_x, max_x, dir, target_x, timer, dt } = input
    switch (choose('move_hunter', input)) {
      case 'patrol_step': {
        const next = x + dir * tunings.hunter.patrol * dt
        if (next <= min_x) return answer('patrol_step', { x: min_x, dir: 1 })
        if (next + w >= max_x) return answer('patrol_step', { x: max_x - w, dir: -1 })
        return answer('patrol_step', { x: next, dir })
      }
      case 'charge_step': {
        const step = toward(x, target_x, input.stride)
        return answer('charge_step', { x: step.at, dir: step.dir })
      }
      case 'arrival': {
        return answer('arrival', { x: target_x, timer: tunings.hunter.search })
      }
      case 'search_step': {
        return answer('search_step', { timer: timer - dt })
      }
      case 'calm': {
        return answer('calm', { x })
      }
    }
  },

  alert_hunter: ({ w, min_x, max_x, target_x }) =>
    answer('charge_order', { target_x: Math.min(max_x - w, Math.max(min_x, target_x - w / 2)) }),

  roll_eye: ({ kind, x, radius, dir, min_x, max_x, clatter, dt }) => {
    const next = x + dir * eye.pace * eyeFactor(kind) * dt
    const bounced = bounce(next, dir, { low: min_x + radius, high: max_x - radius })
    const remaining = clatter - dt
    const clatters = remaining <= 0
    return answer('rolled', {
      ...bounced,
      clatter: clatters ? eye.clatter : remaining,
      clatters,
    })
  },

  move_spider: (input) => {
    const { y, dir, min_y, max_y, target_y, timer, dt } = input
    switch (choose('move_spider', input)) {
      case 'crawl_step': {
        const next = y + dir * tunings.spider.crawl * dt
        if (next <= min_y) return answer('crawl_step', { y: min_y, dir: 1 })
        if (next >= max_y) return answer('crawl_step', { y: max_y, dir: -1 })
        return answer('crawl_step', { y: next, dir })
      }
      case 'rush_step': {
        const step = toward(y, target_y, input.stride)
        return answer('rush_step', { y: step.at, dir: step.dir })
      }
      case 'lurk': {
        return answer('lurk', { y: target_y, timer: tunings.spider.lurk })
      }
      case 'wait_step': {
        return answer('wait_step', { timer: timer - dt })
      }
      case 'resume': {
        return answer('resume', { y })
      }
    }
  },

  alert_spider: ({ min_y, max_y, target_y }) =>
    answer('rush_order', { target_y: Math.min(max_y, Math.max(min_y, target_y)) }),

  touch_creature: (input) =>
    choose('touch_creature', input) === 'harmless'
      ? answer('harmless')
      : answer('deadly', { creature: input.creature }),

  hit_creature: (input) =>
    choose('hit_creature', input) === 'hatched'
      ? answer('hatched', { young: 2, radius: eye.radius.hatchling, speed: eye.hatchlingPace })
      : answer('slain', { creature: input.creature }),

  stomp_creature: (input) => {
    const chosen = choose('stomp_creature', input)
    if (chosen === 'missed') return answer('missed')
    const rise = -tunings.stomp.bounce
    return chosen === 'burst'
      ? answer('burst', { young: 2, radius: eye.radius.hatchling, speed: eye.hatchlingPace, rise })
      : answer('squashed', { creature: input.creature, rise })
  },

  size_body: ({ body }) => answer('body_size', tunings.body[body]),
} satisfies DomainCore
