import { answer, choose, type DomainCore } from './contracts/echoes/echoes.generated'
import { Arguments } from './echoes.numbers'
const { outputs } = Arguments
const modes = outputs.place_note.note.follows_the_scale.scales
const progressions = outputs.chord_at.chord.follows_the_progression.progressions
const beat = outputs.snap_to_beat.beat.waits_for_the_grid
const grid = 60 / beat.tempo / beat.slices
const echoLimit = outputs.order_echoes.echo_order.rings_in_order.limit
const ridges = {
  ...outputs.light_ridges.lit.lights_the_ridges,
  ...outputs.glow_ridges.ridge_light.fades_slowly,
}
const framing = outputs.frame_threshold.view.pulls_back_over_the_cave
const sweep = outputs.sweep_cave.sweep.sweeps_the_whole_cave
const rays = outputs.plan_ink.ink_plan.casts_rays_for_its_size
const threat = outputs.measure_danger.danger.rises_with_the_nearest_threat
const wave = outputs.fade_wave.spreading.spreads_at_its_pace

const modulo = (value: number, base: number): number => ((value % base) + base) % base

const at = (list: readonly number[], index: number): number =>
  list.reduce((found, value, place) => (place === modulo(index, list.length) ? value : found), 0)

const hunterThreat = (mode: string, distance: number): number => {
  if (mode === 'charge') return threat.charge_threat
  if (mode === 'search') return threat.search_threat
  return Math.max(0, threat.patrol_threat * (1 - distance / threat.hunter_reach))
}

const spiderThreat = (mode: string, distance: number): number =>
  mode === 'rush'
    ? threat.rush_threat
    : Math.max(0, threat.spider_threat * (1 - distance / threat.spider_reach))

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

  light_ridges: (input) =>
    choose('light_ridges', input) === 'lit'
      ? answer('lit', {
          strength: Math.max(
            input.current,
            Math.min(
              1,
              ridges.softest +
                ((1 - ridges.softest) * (input.radius - ridges.quietest)) / ridges.span,
            ),
          ),
        })
      : answer('unlit', { strength: input.current }),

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
      thickness: Math.max(1, wider * framing.thicken),
      sparse: wider > framing.sparse_at,
    })
  },

  sweep_cave: ({ farthest }) =>
    answer('sweep', {
      speed: Math.max(sweep.speed, farthest / sweep.seconds),
      lasts: sweep.lasts,
    }),

  plan_ink: ({ radius }) =>
    answer('ink_plan', {
      rays: Math.round(Math.min(rays.most, Math.max(rays.fewest, radius * rays.density))),
      lasts: rays.lasts,
    }),

  measure_danger: ({ hunters, eyes, spiders }) =>
    answer('danger', {
      tension: Math.max(
        0,
        ...hunters.map((hunter) => hunterThreat(hunter.mode, hunter.distance)),
        ...eyes.map((distance) =>
          Math.max(0, threat.eye_threat * (1 - distance / threat.eye_reach)),
        ),
        ...spiders.map((spider) => spiderThreat(spider.mode, spider.distance)),
      ),
    }),

  light_exit: ({ touched, lit, dt }) =>
    answer('glow', {
      lit: touched ? outputs.light_exit.glow.glows_after_a_wave.seconds : Math.max(0, lit - dt),
    }),

  fade_wave: (input) => {
    const front = input.age * wave.speed
    return choose('fade_wave', input) === 'spreading'
      ? answer('spreading', { front })
      : answer('faded', { front })
  },

  keep_strokes: ({ count }) =>
    answer('kept', {
      count: Math.min(count, outputs.keep_strokes.kept.keeps_the_newest.most_strokes),
    }),

  join_hits: ({ gaps }) =>
    answer('joins', {
      joined: gaps.map((gap) => gap <= outputs.join_hits.joins.joins_near_hits.gap),
    }),
} satisfies DomainCore
