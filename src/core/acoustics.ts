import {
  answer,
  choose,
  type DomainCore,
  type Material,
  type Verb,
} from './contracts/acoustics/acoustics.generated'
import { Arguments } from './acoustics.numbers'

const ripple = Arguments.outputs.emit_sound.ripple
const ink = Arguments.outputs.ink_signature.ink

const grown = (size: { base: number; growth: number }, intensity: number): number =>
  size.base + size.growth * intensity

const radiusOf = (verb: Verb, intensity: number): number => {
  switch (verb) {
    case 'footstep': {
      return ripple.footstep_is_small.radius
    }
    case 'landing': {
      return grown(ripple.landing_scales_with_the_fall, intensity)
    }
    case 'tap': {
      return ripple.tap_is_tight.radius
    }
    case 'clap': {
      return grown(ripple.clap_scales_with_the_charge, intensity)
    }
    case 'pebble': {
      return grown(ripple.pebble_scales_with_the_impact, intensity)
    }
    case 'chime': {
      return ripple.chime_pulse_is_steady.radius
    }
    case 'roll': {
      return ripple.roll_is_a_rumble.radius
    }
    case 'flap': {
      return ripple.flap_is_a_flutter.radius
    }
    case 'cry': {
      return ripple.cry_is_loud.radius
    }
    case 'crack': {
      return ripple.crack_is_a_warning.radius
    }
  }
}

const inks: Readonly<Record<Material, { color: string; reflects: boolean }>> = {
  stone: { color: ink.stone_is_crisp_white.color, reflects: true },
  moss: { color: ink.moss_is_muted_sage.color, reflects: false },
  hazard: { color: ink.hazard_is_crimson.color, reflects: true },
  chime: { color: ink.chime_is_cyan.color, reflects: true },
  exit: { color: ink.exit_is_gold.color, reflects: true },
}

export const acoustics = {
  emit_sound: (input) =>
    choose('emit_sound', input) === 'silence'
      ? answer('silence', { surface: input.surface })
      : answer('ripple', { radius: radiusOf(input.verb, input.intensity) }),

  hear_ripple: (input) =>
    choose('hear_ripple', input) === 'charge'
      ? answer('charge', { target_x: input.origin_x, target_y: input.origin_y })
      : answer('unheard', { radius: input.radius }),

  strike_chime: (input) =>
    choose('strike_chime', input) === 'resonance'
      ? answer('resonance', {
          duration: Arguments.outputs.strike_chime.resonance.rings_eight_seconds.duration,
        })
      : answer('no_resonance', { verb: input.verb }),

  resolve_contact: (input) => {
    switch (choose('resolve_contact', input)) {
      case 'perished': {
        return answer('perished', { cause: input.material })
      }
      case 'escaped': {
        return answer('escaped', { material: input.material })
      }
      case 'footing': {
        return answer('footing', { material: input.material })
      }
    }
  },

  ink_signature: ({ material }) => answer('ink', inks[material]),
} satisfies DomainCore
