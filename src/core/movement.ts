import { answer, type DomainCore } from './contract/movement/movement.generated'
import { tuning } from './tuning'

const footing = (buffer: number, coyote: number): boolean => buffer > 0 && coyote > 0

export const movement = {
  take_off: ({ grounded, buffer, coyote, pressed, flapped, wall, clinging, fall_speed }) => {
    if (footing(buffer, coyote)) return answer('jump', { rise: -tuning.jumpSpeed })
    const airborne = pressed && !grounded
    if (airborne && wall !== 0 && (clinging || fall_speed > tuning.wallKickFall)) {
      return answer('wall_kick', {
        rise: -tuning.wallKickSpeed,
        push: -tuning.wallKickPush * wall,
        lock: tuning.wallKickLock,
      })
    }
    if (airborne && !flapped) return answer('flap', { rise: -tuning.flapSpeed })
    return answer('no_take_off', { fall_speed })
  },

  cut_jump: ({ held, rise_speed, flapped }) =>
    answer('speed_change', { factor: !held && rise_speed < 0 && !flapped ? tuning.jumpCut : 1 }),

  grip_wall: ({ wall, pushing, grounded, fall_speed, clinging }) => {
    const holds =
      wall !== 0 &&
      pushing === wall &&
      !grounded &&
      fall_speed > 0 &&
      (clinging || fall_speed > tuning.wallKickFall)
    return holds
      ? answer('cling', { slide: Math.min(fall_speed, tuning.wallSlideSpeed), wall })
      : answer('let_go', { fall_speed })
  },

  land: ({ landed, fall_speed }) =>
    landed && fall_speed > tuning.landingMinSpeed
      ? answer('thud', {
          intensity: Math.min(
            1,
            (fall_speed - tuning.landingMinSpeed) / (tuning.maxFall - tuning.landingMinSpeed),
          ),
        })
      : answer('soft_landing', { fall_speed }),

  steer: ({ direction, grounded, speed, locked, dt }) => {
    if (locked) return answer('locked_run', { speed })
    const target = direction * tuning.runSpeed
    const change = (grounded ? tuning.groundAccel : tuning.airAccel) * dt
    const next =
      speed < target ? Math.min(target, speed + change) : Math.max(target, speed - change)
    return answer('run', { speed: next })
  },

  fall: ({ fall_speed, dt }) =>
    answer('falling', { fall_speed: Math.min(tuning.maxFall, fall_speed + tuning.gravity * dt) }),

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
} satisfies DomainCore
