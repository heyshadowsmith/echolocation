import { answer, choose, type DomainCore } from './contracts/actions/actions.generated'
import { promises } from './actions.promises'
import { tunings } from './actions.tunings'
const { bounce } = tunings
const { tapTime } = promises

const facingOf = (aim: number, facing: number): number => {
  if (aim > tunings.faceDeadZone) return 1
  return aim < -tunings.faceDeadZone ? -1 : facing
}

export const actions = {
  voice: (input) => {
    switch (choose('voice', input)) {
      case 'charging_voice': {
        return answer('charging_voice', {
          charge: input.charging ? input.charge + input.dt : 0,
        })
      }
      case 'quiet': {
        return answer('quiet', { charge: 0 })
      }
      case 'tap': {
        return answer('tap', { charge: input.charge })
      }
      case 'yell': {
        return answer('yell', {
          intensity: Math.min(1, (input.charge - tapTime) / tunings.yellGrowth),
        })
      }
    }
  },

  throw_pebble: ({ aim_x, aim_y }) => {
    const length = Math.hypot(aim_x, aim_y) || 1
    return answer('thrown', {
      vx: (aim_x / length) * tunings.throwSpeed,
      vy: (aim_y / length) * tunings.throwSpeed,
    })
  },

  face_aim: ({ aim_x, facing }) => answer('faced', { facing: facingOf(aim_x, facing) }),

  bounce_pebble: ({ axis, speed, across }) =>
    answer('bounced', {
      speed: -speed * bounce.share,
      across: axis === 'y' ? across * bounce.skid : across,
      intensity: Math.min(1, Math.abs(speed) / bounce.impact),
    }),

  retire_pebble: (input) =>
    choose('retire_pebble', input) === 'spent'
      ? answer('spent', { bounces: input.bounces })
      : answer('flying', { bounces: input.bounces }),

  choose_throw: (input) =>
    choose('choose_throw', input) === 'seed' ? answer('seed') : answer('pebble'),

  burst_seed: (input) =>
    choose('burst_seed', input) === 'bursts' ? answer('bursts') : answer('flies'),

  cool_arm: ({ thrown, cooldown, dt }) =>
    answer('arm', {
      cooldown: thrown ? tunings.armRest : Math.max(0, cooldown - dt),
    }),

  ring_chime: ({ remaining, pulse_timer, dt }) => {
    const left = Math.max(0, remaining - dt)
    const timer = remaining > 0 ? pulse_timer - dt : 0
    return answer('chime', {
      remaining: left,
      pulse_timer: timer <= 0 && left > 0 ? tunings.chimePulse : timer,
      pulses: left > 0 && pulse_timer <= dt,
    })
  },

  reveal: ({ touched, revealed, dt }) =>
    answer('shown', {
      revealed: touched ? tunings.revealTime : Math.max(0, revealed - dt),
    }),

  drop_pebble: ({ vy, dt }) => answer('dropped', { vy: vy + tunings.pebbleGravity * dt }),
} satisfies DomainCore
