import { answer, type DomainCore } from './contract/actions/actions.generated'
import { tuning } from './tuning'

const facingOf = (aim: number, facing: number): number => {
  if (aim > 0.1) return 1
  return aim < -0.1 ? -1 : facing
}

export const actions = {
  voice: ({ pulsing, charging, charge, dt }) => {
    if (pulsing) return answer('charging_voice', { charge: charging ? charge + dt : 0 })
    if (!charging) return answer('quiet', { charge: 0 })
    if (charge < tuning.tapTime) return answer('tap', { charge })
    return answer('clap', {
      intensity: Math.min(1, (charge - tuning.tapTime) / tuning.fullCharge),
    })
  },

  throw_pebble: ({ aim_x, aim_y }) => {
    const length = Math.hypot(aim_x, aim_y) || 1
    return answer('thrown', {
      vx: (aim_x / length) * tuning.pebbleSpeed,
      vy: (aim_y / length) * tuning.pebbleSpeed,
    })
  },

  face_aim: ({ aim_x, facing }) => answer('faced', { facing: facingOf(aim_x, facing) }),

  bounce_pebble: ({ axis, speed, across }) =>
    answer('bounced', {
      speed: -speed * tuning.pebbleRestitution,
      across: axis === 'y' ? across * 0.8 : across,
      intensity: Math.min(1, Math.abs(speed) / tuning.pebbleImpactScale),
    }),

  retire_pebble: ({ bounces, age, struck }) =>
    struck || bounces >= tuning.pebbleMaxBounces || age >= tuning.pebbleLife
      ? answer('spent', { bounces })
      : answer('flying', { bounces }),

  cool_arm: ({ thrown, cooldown, dt }) =>
    answer('arm', { cooldown: thrown ? tuning.pebbleCooldown : Math.max(0, cooldown - dt) }),

  ring_chime: ({ remaining, pulse_timer, dt }) => {
    const left = Math.max(0, remaining - dt)
    const timer = remaining > 0 ? pulse_timer - dt : 0
    return answer('chime', {
      remaining: left,
      pulse_timer: timer <= 0 && left > 0 ? tuning.chimePulseInterval : timer,
      pulses: left > 0 && pulse_timer <= dt,
    })
  },

  reveal: ({ touched, revealed, dt }) =>
    answer('shown', {
      revealed: touched ? tuning.hunterRevealTime : Math.max(0, revealed - dt),
    }),
} satisfies DomainCore
