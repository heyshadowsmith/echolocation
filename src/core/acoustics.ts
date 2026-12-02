import {
  answer,
  type ContactMaterial,
  type DomainCore,
  type Material,
  type Verb,
} from './contracts/acoustics/acoustics.generated'
import { Arguments } from './acoustics.numbers'
const absorbedVerbs: ReadonlySet<Verb> = new Set(['footstep', 'landing', 'pebble', 'roll'])
const strikingVerbs: ReadonlySet<Verb> = new Set(['clap', 'pebble'])
const lethal: ReadonlySet<ContactMaterial> = new Set(['hazard', 'hunter', 'eye', 'spider'])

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

const squaredDistance = (ax: number, ay: number, bx: number, by: number): number =>
  (ax - bx) * (ax - bx) + (ay - by) * (ay - by)

export const acoustics = {
  emit_sound: ({ verb, surface, intensity }) =>
    surface === 'moss' && absorbedVerbs.has(verb)
      ? answer('silence', { surface })
      : answer('ripple', { radius: radiusOf(verb, intensity) }),

  hear_ripple: ({ hunter_x, hunter_y, origin_x, origin_y, radius }) =>
    squaredDistance(hunter_x, hunter_y, origin_x, origin_y) <= radius * radius
      ? answer('charge', { target_x: origin_x, target_y: origin_y })
      : answer('unheard', { radius }),

  strike_chime: ({ verb }) =>
    strikingVerbs.has(verb)
      ? answer('resonance', {
          duration: Arguments.outputs.strike_chime.resonance.rings_eight_seconds.duration,
        })
      : answer('no_resonance', { verb }),

  resolve_contact: ({ material }) => {
    if (lethal.has(material)) {
      return answer('perished', { cause: material })
    }
    if (material === 'exit') return answer('escaped', { material })
    return answer('footing', { material })
  },

  ink_signature: ({ material }) => answer('ink', inks[material]),
} satisfies DomainCore
