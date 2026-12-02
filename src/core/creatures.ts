import { answer, type DomainCore } from './contracts/creatures/creatures.generated'
import { Arguments } from './creatures.numbers'
const { outputs } = Arguments
const hunter = {
  patrol: outputs.move_hunter.patrol_step.walks_slowly_on_its_beat.pace,
  charge: outputs.move_hunter.charge_step.sprints_toward_the_sound.pace,
  search: outputs.move_hunter.arrival.searches_for_a_while.seconds,
}
const roll = outputs.roll_eye.rolled.rolls_at_its_speed
const clatterTime = outputs.roll_eye.rolled.clatters_steadily.seconds
const spider = {
  crawl: outputs.move_spider.crawl_step.crawls_slowly_on_its_wall.pace,
  rush: outputs.move_spider.rush_step.rushes_toward_the_sound.pace,
  wait: outputs.move_spider.lurk.lurks_for_a_while.seconds,
}
const young = outputs.hit_creature.hatched.bursts_into_two
const sizes = outputs.size_body.body_size.sized_by_body

const bodySize = (body: 'wanderer' | 'hunter' | 'pebble') => {
  if (body === 'wanderer') return { w: sizes.wanderer_w, h: sizes.wanderer_h }
  return body === 'hunter'
    ? { w: sizes.hunter_w, h: sizes.hunter_h }
    : { w: sizes.pebble_size, h: sizes.pebble_size }
}

const eyeFactor = (kind: 'eye' | 'nest' | 'hatchling'): number => {
  if (kind === 'nest') return roll.nest_pace
  return kind === 'hatchling' ? roll.hatchling_pace : 1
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
      const next = x + dir * hunter.patrol * dt
      if (next <= min_x) return answer('patrol_step', { x: min_x, dir: 1 })
      if (next + w >= max_x) return answer('patrol_step', { x: max_x - w, dir: -1 })
      return answer('patrol_step', { x: next, dir })
    }
    if (mode === 'charge') {
      const step = along(x, target_x, hunter.charge * dt)
      return step.near
        ? answer('arrival', { x: target_x, timer: hunter.search })
        : answer('charge_step', { x: step.at, dir: step.dir })
    }
    return timer > dt ? answer('search_step', { timer: timer - dt }) : answer('calm', { x })
  },

  alert_hunter: ({ w, min_x, max_x, target_x }) =>
    answer('charge_order', { target_x: Math.min(max_x - w, Math.max(min_x, target_x - w / 2)) }),

  roll_eye: ({ kind, x, radius, dir, min_x, max_x, clatter, dt }) => {
    const next = x + dir * roll.pace * eyeFactor(kind) * dt
    const bounced = bounce(next, dir, { low: min_x + radius, high: max_x - radius })
    const remaining = clatter - dt
    const clatters = remaining <= 0
    return answer('rolled', {
      ...bounced,
      clatter: clatters ? clatterTime : remaining,
      clatters,
    })
  },

  move_spider: ({ mode, y, dir, min_y, max_y, target_y, timer, dt }) => {
    if (mode === 'crawl') {
      const next = y + dir * spider.crawl * dt
      if (next <= min_y) return answer('crawl_step', { y: min_y, dir: 1 })
      if (next >= max_y) return answer('crawl_step', { y: max_y, dir: -1 })
      return answer('crawl_step', { y: next, dir })
    }
    if (mode === 'rush') {
      const step = along(y, target_y, spider.rush * dt)
      return step.near
        ? answer('lurk', { y: target_y, timer: spider.wait })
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
      ? answer('hatched', { young: 2, radius: young.hatchling_radius, speed: young.hatchling_pace })
      : answer('slain', { creature }),

  size_body: ({ body }) => answer('body_size', bodySize(body)),
} satisfies DomainCore
