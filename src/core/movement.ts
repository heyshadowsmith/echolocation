import { answer, type DomainCore } from './contracts/movement/movement.generated'
import { Arguments } from './movement.numbers'
const { outputs, operations } = Arguments
const kick = outputs.take_off.wall_kick.kick_goes_up_and_away
const thud = outputs.land.thud.grows_with_the_fall
const run = outputs.steer.run.accelerates_toward_the_target
const gravity = outputs.fall.falling.falls_with_gravity
const grace = outputs.count_grace.grace.keeps_a_moment_of_grace

const moves = {
  jumpSpeed: outputs.take_off.jump.jump_is_full.rise,
  kickFall: outputs.take_off.wall_kick.kicks_from_a_wall.speed,
  flapSpeed: outputs.take_off.flap.flap_is_a_small_hop.rise,
  jumpCut: operations.cut_jump.cuts_or_keeps.share,
  slideSpeed: outputs.grip_wall.cling.slides_slowly.speed,
  landingSpeed: thud.speed,
} as const

const footing = (buffer: number, coyote: number): boolean => buffer > 0 && coyote > 0

export const movement = {
  take_off: ({ grounded, buffer, coyote, pressed, flapped, wall, clinging, fall_speed }) => {
    if (footing(buffer, coyote)) return answer('jump', { rise: -moves.jumpSpeed })
    const airborne = pressed && !grounded
    if (airborne && wall !== 0 && (clinging || fall_speed > moves.kickFall)) {
      return answer('wall_kick', {
        rise: -kick.rise,
        push: -kick.push * wall,
        lock: kick.seconds,
      })
    }
    if (airborne && !flapped) return answer('flap', { rise: -moves.flapSpeed })
    return answer('no_take_off', { fall_speed })
  },

  cut_jump: ({ held, rise_speed, flapped }) =>
    answer('speed_change', { factor: !held && rise_speed < 0 && !flapped ? moves.jumpCut : 1 }),

  grip_wall: ({ wall, pushing, grounded, fall_speed, clinging }) => {
    const holds =
      wall !== 0 &&
      pushing === wall &&
      !grounded &&
      fall_speed > 0 &&
      (clinging || fall_speed > moves.kickFall)
    return holds
      ? answer('cling', { slide: Math.min(fall_speed, moves.slideSpeed), wall })
      : answer('let_go', { fall_speed })
  },

  land: ({ landed, fall_speed }) =>
    landed && fall_speed > moves.landingSpeed
      ? answer('thud', {
          intensity: Math.min(1, (fall_speed - thud.speed) / (thud.cap - thud.speed)),
        })
      : answer('soft_landing', { fall_speed }),

  steer: ({ direction, grounded, speed, locked, dt }) => {
    if (locked) return answer('locked_run', { speed })
    const target = direction * run.speed
    const change = (grounded ? run.ground_accel : run.air_accel) * dt
    const next =
      speed < target ? Math.min(target, speed + change) : Math.max(target, speed - change)
    return answer('run', { speed: next })
  },

  fall: ({ fall_speed, dt }) =>
    answer('falling', { fall_speed: Math.min(gravity.cap, fall_speed + gravity.accel * dt) }),

  collide: ({ axis, size, speed, solid_start, solid_size }) =>
    speed > 0
      ? answer('blocked_ahead', { position: solid_start - size, speed: 0, landed: axis === 'y' })
      : answer('blocked_behind', { position: solid_start + solid_size, speed: 0, landed: false }),

  find_wall: ({ grounded, right, left }) => {
    if (grounded) return answer('no_wall', { side: 0 })
    if (right !== 'none') return answer('wall', { side: 1, surface: right })
    return left === 'none'
      ? answer('no_wall', { side: 0 })
      : answer('wall', { side: -1, surface: left })
  },

  count_grace: ({ pressed, grounded, buffer, coyote, dt }) =>
    answer('grace', {
      buffer: pressed ? grace.buffer_time : Math.max(0, buffer - dt),
      coyote: grounded ? grace.coyote_time : Math.max(0, coyote - dt),
    }),
} satisfies DomainCore
