import { answer, type DomainCore } from './contract/echoes/domain.generated'
import { echoLimit, grid, modes, progressions } from './harmony'
import { tuning } from './tuning'

const modulo = (value: number, base: number): number => ((value % base) + base) % base

const at = (list: readonly number[], index: number): number =>
  list.reduce((found, value, place) => (place === modulo(index, list.length) ? value : found), 0)

const hunterThreat = (mode: string, distance: number): number => {
  if (mode === 'charge') return 1
  if (mode === 'search') return 0.7
  return Math.max(0, 0.35 * (1 - distance / 320))
}

const spiderThreat = (mode: string, distance: number): number =>
  mode === 'rush' ? 0.8 : Math.max(0, 0.5 * (1 - distance / 260))

const ridges = { loud: 400, softest: 0.4, quietest: 210, span: 440, rise: 0.3, fade: 8 }
const framing = { pull: 2, sparse: 1.5 }

const ridgeLight = (age: number, strength: number): number => {
  if (age < 0 || age > ridges.rise + ridges.fade) return 0
  const rise = age / ridges.rise
  const fade = 1 - (age - ridges.rise) / ridges.fade
  return age < ridges.rise ? strength * rise * rise * (3 - 2 * rise) : strength * fade * fade
}

export const echoes = {
  place_note: ({ degree, root, mode_name }) => {
    const scale = modes[mode_name]
    const octave = Math.floor(degree / scale.length)
    const step = at(scale, degree)
    return answer('note', { semitones: root + 12 * octave + step })
  },

  snap_to_beat: ({ time }) =>
    answer('beat', { at: Math.max(0, Math.ceil(time / grid - 1e-9)) * grid }),

  chord_at: ({ bar, mode_name }) => {
    const progression = progressions[mode_name]
    const root = at(progression, bar)
    return answer('chord', { degrees: [root, root + 2, root + 4] })
  },

  order_echoes: ({ slots }) =>
    answer('echo_order', {
      slots: [...new Set(slots)].sort((a, b) => a - b).slice(0, echoLimit),
    }),

  light_ridges: ({ verb, radius, current }) =>
    verb === 'clap' || radius >= ridges.loud
      ? answer('lit', {
          strength: Math.max(
            current,
            Math.min(1, ridges.softest + (0.6 * (radius - ridges.quietest)) / ridges.span),
          ),
        })
      : answer('unlit', { strength: current }),

  glow_ridges: ({ age, strength }) => answer('ridge_light', { light: ridgeLight(age, strength) }),

  frame_threshold: ({ lingered, scale, whole, from_x, from_y, to_x, to_y }) => {
    const t = Math.min(1, lingered / framing.pull)
    const amount = t * t * (3 - 2 * t)
    const framed = 1 / ((1 - amount) / scale + amount / whole)
    const wider = scale / framed
    return answer('view', {
      amount,
      scale: framed,
      x: from_x + (to_x - from_x) * amount,
      y: from_y + (to_y - from_y) * amount,
      thickness: Math.max(1, wider * 0.8),
      sparse: wider > framing.sparse,
    })
  },

  sweep_cave: ({ farthest }) =>
    answer('sweep', {
      speed: Math.max(tuning.waveSpeed, farthest / tuning.sweepTime),
      lasts: tuning.sweepLasts,
    }),

  plan_ink: ({ radius }) =>
    answer('ink_plan', {
      rays: Math.round(Math.min(240, Math.max(48, radius * 0.4))),
      lasts: tuning.inkLife,
    }),

  measure_danger: ({ hunters, eyes, spiders }) =>
    answer('danger', {
      tension: Math.max(
        0,
        ...hunters.map((hunter) => hunterThreat(hunter.mode, hunter.distance)),
        ...eyes.map((distance) => Math.max(0, 0.5 * (1 - distance / 260))),
        ...spiders.map((spider) => spiderThreat(spider.mode, spider.distance)),
      ),
    }),

  light_exit: ({ touched, lit, dt }) =>
    answer('glow', { lit: touched ? tuning.exitLitTime : Math.max(0, lit - dt) }),

  fade_wave: ({ age, radius }) => {
    const front = age * tuning.waveSpeed
    return front < radius + 60 ? answer('spreading', { front }) : answer('faded', { front })
  },
} satisfies DomainCore
