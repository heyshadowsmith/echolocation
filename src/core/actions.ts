import { answer, choose, type DomainCore } from './contracts/actions/actions.generated'
import { Arguments } from './actions.numbers'
const { outputs } = Arguments
const clap = outputs.voice.clap.claps_on_a_long_press
const bounce = outputs.bounce_pebble.bounced.bounces_back
const revealTime = outputs.reveal.shown.shows_after_a_wave.seconds
const deadZone = outputs.face_aim.faced.faces_the_aim.dead_zone

const facingOf = (aim: number, facing: number): number => {
  if (aim > deadZone) return 1
  return aim < -deadZone ? -1 : facing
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
      case 'clap': {
        return answer('clap', {
          intensity: Math.min(1, (input.charge - clap.seconds) / clap.full),
        })
      }
    }
  },

  throw_pebble: ({ aim_x, aim_y }) => {
    const length = Math.hypot(aim_x, aim_y) || 1
    return answer('thrown', {
      vx: (aim_x / length) * outputs.throw_pebble.thrown.flies_at_throwing_speed.pace,
      vy: (aim_y / length) * outputs.throw_pebble.thrown.flies_at_throwing_speed.pace,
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

  cool_arm: ({ thrown, cooldown, dt }) =>
    answer('arm', {
      cooldown: thrown
        ? outputs.cool_arm.arm.rests_after_a_throw.seconds
        : Math.max(0, cooldown - dt),
    }),

  ring_chime: ({ remaining, pulse_timer, dt }) => {
    const left = Math.max(0, remaining - dt)
    const timer = remaining > 0 ? pulse_timer - dt : 0
    return answer('chime', {
      remaining: left,
      pulse_timer:
        timer <= 0 && left > 0 ? outputs.ring_chime.chime.rings_and_pulses.seconds : timer,
      pulses: left > 0 && pulse_timer <= dt,
    })
  },

  reveal: ({ touched, revealed, dt }) =>
    answer('shown', {
      revealed: touched ? revealTime : Math.max(0, revealed - dt),
    }),

  drop_pebble: ({ vy, dt }) =>
    answer('dropped', { vy: vy + outputs.drop_pebble.dropped.falls_under_its_gravity.pull * dt }),
} satisfies DomainCore
