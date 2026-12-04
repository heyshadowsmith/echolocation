import { answer, choose, type DomainCore } from './contracts/echoes/echoes.generated'
import { promises } from './echoes.promises'
import { tunings } from './echoes.tunings'
const { progressions, ridges, view, sweep, ink, threat } = tunings
const grid = 60 / tunings.tempo / tunings.stepsInABeat
const { scales } = promises

const modulo = (value: number, base: number): number => ((value % base) + base) % base

const at = (list: readonly number[], index: number): number =>
  list.reduce((found, value, place) => (place === modulo(index, list.length) ? value : found), 0)

const hunterThreat = (mode: string, distance: number): number => {
  if (mode === 'charge') return threat.charge
  if (mode === 'search') return threat.search
  return Math.max(0, threat.patrol * (1 - distance / threat.hunterReach))
}

const spiderThreat = (mode: string, distance: number): number =>
  mode === 'rush' ? threat.rush : Math.max(0, threat.spider * (1 - distance / threat.spiderReach))

const ridgeLight = (age: number, strength: number): number => {
  if (age < 0 || age > ridges.rise + ridges.fade) return 0
  const rise = age / ridges.rise
  const fade = 1 - (age - ridges.rise) / ridges.fade
  return age < ridges.rise ? strength * rise * rise * (3 - 2 * rise) : strength * fade * fade
}

export const echoes = {
  place_note: ({ degree, root, mode_name }) => {
    const scale = scales[mode_name]
    const octave = Math.floor(degree / scale.length)
    const step = at(scale, degree)
    return answer('note', { semitones: root + 12 * octave + step })
  },

  snap_to_beat: ({ time }) =>
    answer('beat', { at: Math.max(0, Math.ceil(time / grid - 1e-9)) * grid }),

  chord_at: ({ bar, mode_name, stones }) => {
    const progression = progressions[mode_name]
    const root = at(progression, bar)
    const voices = 3 + Math.min(stones, promises.stoneVoices)
    return answer('chord', {
      degrees: Array.from({ length: voices }, (_, index) => root + index * 2),
    })
  },

  order_echoes: ({ slots }) =>
    answer('echo_order', {
      slots: [...new Set(slots)].sort((a, b) => a - b).slice(0, tunings.echoNotes),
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
    const t = Math.min(1, lingered / view.pull)
    const amount = t * t * (3 - 2 * t)
    const framed = 1 / ((1 - amount) / scale + amount / whole)
    const wider = scale / framed
    return answer('view', {
      amount,
      scale: framed,
      x: from_x + (to_x - from_x) * amount,
      y: from_y + (to_y - from_y) * amount,
      thickness: Math.max(1, wider * view.thicken),
      sparse: wider > view.sparseAt,
    })
  },

  sweep_cave: ({ farthest }) =>
    answer('sweep', {
      speed: Math.max(tunings.waveSpeed, farthest / sweep.seconds),
      lasts: sweep.lasts,
    }),

  plan_ink: ({ radius, dark }) =>
    answer('ink_plan', {
      rays: Math.round(Math.min(ink.most, Math.max(ink.fewest, radius * ink.density))),
      lasts: dark ? ink.darkLasts : ink.lasts,
      lasting: ink.lasting,
    }),

  measure_danger: ({ hunters, eyes, spiders }) =>
    answer('danger', {
      tension: Math.max(
        0,
        ...hunters.map((hunter) => hunterThreat(hunter.mode, hunter.distance)),
        ...eyes.map((distance) => Math.max(0, threat.eye * (1 - distance / threat.eyeReach))),
        ...spiders.map((spider) => spiderThreat(spider.mode, spider.distance)),
      ),
    }),

  light_exit: ({ touched, lit, dt }) =>
    answer('glow', {
      lit: touched ? tunings.exitGlow : Math.max(0, lit - dt),
    }),

  fade_wave: (input) =>
    choose('fade_wave', input) === 'spreading' ? answer('spreading') : answer('faded'),

  keep_strokes: ({ count }) =>
    answer('kept', {
      count: Math.min(count, tunings.mostStrokes),
    }),

  join_hits: ({ gaps }) =>
    answer('joins', {
      joined: gaps.map((gap) => gap <= tunings.joinGap),
    }),

  echo_sound: (input) =>
    choose('echo_sound', input) === 'returns'
      ? answer('returns', { x: input.left + input.right - input.x, delay: tunings.echoDelay })
      : answer('fades'),

  time_effect: ({ effect }) => answer('effect_life', { lasts: tunings.effects[effect] }),

  show_stone: (input) => {
    switch (choose('show_stone', input)) {
      case 'taken': {
        return answer('taken')
      }
      case 'missed': {
        return answer('missed')
      }
      case 'glimpsed': {
        return answer('glimpsed')
      }
      case 'unseen': {
        return answer('unseen')
      }
    }
  },

  light_storm: ({ farthest }) =>
    answer('storm_light', {
      speed: Math.max(tunings.waveSpeed, farthest / tunings.storm.spread),
      lasts: tunings.storm.lasts,
    }),

  burn_storm: (input) =>
    choose('burn_storm', input) === 'burning'
      ? answer('burning', { left: input.left - input.dt })
      : answer('burnt_out'),

  call_stone: (input) =>
    choose('call_stone', input) === 'calls'
      ? answer('calls')
      : answer('waits', { since: input.since + input.dt }),

  crackle_storm: (input) =>
    choose('crackle_storm', input) === 'crackles'
      ? answer('crackles')
      : answer('waits', { since: input.since + input.dt }),

  glow_stone: ({ found, total }) =>
    answer('stone_glow', {
      radius: tunings.stoneGlow.radius,
      lasts: tunings.stoneGlow.lasts,
      last_one: found === total,
    }),
} satisfies DomainCore
