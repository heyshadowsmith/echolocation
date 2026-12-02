import {
  answer,
  choose,
  type DomainCore,
  type Surface,
} from './contracts/movement/movement.generated'
import { Arguments } from './movement.numbers'
const { outputs, operations } = Arguments
const kick = outputs.take_off.wall_kick.kick_goes_up_and_away
const thud = outputs.land.thud.grows_with_the_fall
const run = outputs.steer.run.accelerates_toward_the_target
const gravity = outputs.fall.falling.falls_with_gravity
const grace = outputs.count_grace.grace.keeps_a_moment_of_grace

const moves = {
  jumpSpeed: outputs.take_off.jump.jump_is_full.rise,
  flapSpeed: outputs.take_off.flap.flap_is_a_small_hop.rise,
  jumpCut: operations.cut_jump.cuts_or_keeps.share,
  slideSpeed: outputs.grip_wall.cling.slides_slowly.speed,
} as const

export const movement = {
  take_off: (input) => {
    switch (choose('take_off', input)) {
      case 'jump': {
        return answer('jump', { rise: -moves.jumpSpeed })
      }
      case 'wall_kick': {
        return answer('wall_kick', {
          rise: -kick.rise,
          push: -kick.push * input.wall,
          lock: kick.seconds,
        })
      }
      case 'flap': {
        return answer('flap', { rise: -moves.flapSpeed })
      }
      case 'no_take_off': {
        return answer('no_take_off', { fall_speed: input.fall_speed })
      }
    }
  },

  cut_jump: ({ held, rise_speed, flapped }) =>
    answer('speed_change', { factor: !held && rise_speed < 0 && !flapped ? moves.jumpCut : 1 }),

  grip_wall: (input) =>
    choose('grip_wall', input) === 'cling'
      ? answer('cling', { slide: Math.min(input.fall_speed, moves.slideSpeed), wall: input.wall })
      : answer('let_go', { fall_speed: input.fall_speed }),

  land: (input) =>
    choose('land', input) === 'thud'
      ? answer('thud', {
          intensity: Math.min(1, (input.fall_speed - thud.speed) / (thud.cap - thud.speed)),
        })
      : answer('soft_landing', { fall_speed: input.fall_speed }),

  steer: (input) => {
    if (choose('steer', input) === 'locked_run') return answer('locked_run', { speed: input.speed })
    const { direction, grounded, speed, dt } = input
    const target = direction * run.speed
    const change = (grounded ? run.ground_accel : run.air_accel) * dt
    const next =
      speed < target ? Math.min(target, speed + change) : Math.max(target, speed - change)
    return answer('run', { speed: next })
  },

  fall: ({ fall_speed, dt }) =>
    answer('falling', { fall_speed: Math.min(gravity.cap, fall_speed + gravity.accel * dt) }),

  collide: (input) =>
    choose('collide', input) === 'blocked_ahead'
      ? answer('blocked_ahead', {
          position: input.solid_start - input.size,
          speed: 0,
          landed: input.axis === 'y',
        })
      : answer('blocked_behind', {
          position: input.solid_start + input.solid_size,
          speed: 0,
          landed: false,
        }),

  find_wall: (input) => {
    if (choose('find_wall', input) === 'no_wall') return answer('no_wall', { side: 0 })
    return answer(
      'wall',
      input.right === 'none'
        ? { side: -1, surface: input.left as Surface }
        : { side: 1, surface: input.right },
    )
  },

  count_grace: ({ pressed, grounded, buffer, coyote, dt }) =>
    answer('grace', {
      buffer: pressed ? grace.buffer_time : Math.max(0, buffer - dt),
      coyote: grounded ? grace.coyote_time : Math.max(0, coyote - dt),
    }),
} satisfies DomainCore
