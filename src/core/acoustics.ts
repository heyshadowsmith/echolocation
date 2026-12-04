import {
  answer,
  choose,
  type DomainCore,
  type Material,
  type Verb,
} from './contracts/acoustics/acoustics.generated'
import { tunings } from './acoustics.tunings'

const { radius, ink } = tunings

const grown = (size: { base: number; growth: number }, intensity: number): number =>
  size.base + size.growth * intensity

const radiusOf = (verb: Verb, intensity: number): number => {
  switch (verb) {
    case 'footstep': {
      return radius.footstep
    }
    case 'landing': {
      return grown(radius.landing, intensity)
    }
    case 'tap': {
      return radius.tap
    }
    case 'yell': {
      return grown(radius.yell, intensity)
    }
    case 'pebble': {
      return grown(radius.pebble, intensity)
    }
    case 'chime': {
      return radius.chime
    }
    case 'roll': {
      return radius.roll
    }
    case 'flap': {
      return radius.flap
    }
    case 'cry': {
      return radius.cry
    }
    case 'crack': {
      return radius.crack
    }
  }
}

const inks: Readonly<Record<Material, { color: string; reflects: boolean; lasting: boolean }>> = {
  stone: { color: ink.stone, reflects: true, lasting: false },
  moss: { color: ink.moss, reflects: false, lasting: false },
  hazard: { color: ink.hazard, reflects: true, lasting: false },
  chime: { color: ink.chime, reflects: true, lasting: false },
  exit: { color: ink.exit, reflects: true, lasting: false },
  hollow: { color: ink.hollow, reflects: true, lasting: false },
  crystal: { color: ink.crystal, reflects: true, lasting: true },
  crumble: { color: ink.crumble, reflects: true, lasting: false },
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
          duration: tunings.chimeRing,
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

  paint_surface: ({ material, crumbles }) =>
    answer('paint', { material: crumbles ? 'crumble' : material }),

  heed_sound: (input) =>
    choose('heed_sound', input) === 'heeds' ? answer('heeds') : answer('ignores'),
} satisfies DomainCore
