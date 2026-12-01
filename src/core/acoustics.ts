import {
  answer,
  type ContactMaterial,
  type DomainCore,
  type Material,
  type Verb,
} from './contract/acoustics.generated'

const absorbedVerbs: ReadonlySet<Verb> = new Set(['footstep', 'landing', 'pebble', 'roll'])
const strikingVerbs: ReadonlySet<Verb> = new Set(['clap', 'pebble'])
const lethal: ReadonlySet<ContactMaterial> = new Set(['hazard', 'hunter', 'eye', 'spider'])

const radiusOf = (verb: Verb, intensity: number): number => {
  switch (verb) {
    case 'footstep': {
      return 110
    }
    case 'landing': {
      return 140 + 190 * intensity
    }
    case 'tap': {
      return 210
    }
    case 'clap': {
      return 210 + 440 * intensity
    }
    case 'pebble': {
      return 90 + 240 * intensity
    }
    case 'chime': {
      return 360
    }
    case 'roll': {
      return 150
    }
    case 'flap': {
      return 180
    }
    case 'cry': {
      return 480
    }
    case 'crack': {
      return 160
    }
  }
}

const inks: Readonly<Record<Material, { color: string; reflects: boolean }>> = {
  stone: { color: '#F5F5F5', reflects: true },
  moss: { color: '#3A5A40', reflects: false },
  hazard: { color: '#FF2A4B', reflects: true },
  chime: { color: '#00F0FF', reflects: true },
  exit: { color: '#FFD166', reflects: true },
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
      ? answer('resonance', { duration: 8 })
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
