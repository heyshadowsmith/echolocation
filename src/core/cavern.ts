import {
  answer,
  choose,
  type ChunkKind,
  type DomainCore,
} from './contracts/cavern/cavern.generated'
import { promises } from './cavern.promises'
import { tunings } from './cavern.tunings'
const { chunks, ledge } = tunings
const { earlyDepth: early, deepDepth: deep } = promises

const kinds = Object.keys(tunings.weights) as readonly ChunkKind[]
const among = (list: readonly string[], kind: ChunkKind): boolean => list.includes(kind)

const opened = (kind: ChunkKind, depth: number): boolean =>
  !(depth < early && among(promises.earlyKinds, kind)) &&
  !(depth < deep && among(promises.deepKinds, kind))

const fits = (kind: ChunkKind, index: number, count: number): boolean =>
  index === 0 || index === count - 1
    ? among(promises.calmKinds, kind)
    : (index === count - 2) === among(promises.peakKinds, kind)

const pickFrom = (choices: readonly ChunkKind[], pick: number): ChunkKind => {
  const total = choices.reduce((sum, kind) => sum + tunings.weights[kind], 0)
  const target = pick * total
  return choices.reduce<{ kind: ChunkKind; sum: number }>(
    (state, kind) =>
      state.sum <= target ? { kind, sum: state.sum + tunings.weights[kind] } : state,
    { kind: 'run', sum: 0 },
  ).kind
}

const modeOf = (pick: number): 'minor' | 'dorian' | 'phrygian' => {
  if (pick < 1 / 3) return 'minor'
  return pick < 2 / 3 ? 'dorian' : 'phrygian'
}

const quiet = { cracked: false, collapsed: false, restored: false }

export const cavern = {
  choose_chunk: ({ depth, count, index, pick }) =>
    answer('chunk', {
      kind: pickFrom(
        kinds.filter((kind) => opened(kind, depth) && fits(kind, index, count)),
        pick,
      ),
    }),

  count_chunks: ({ depth }) =>
    answer('chunk_count', { chunks: Math.min(chunks.most, chunks.first + depth) }),

  key_of_depth: ({ depth, pick }) =>
    answer('cavern_key', {
      root: ((-depth % 12) + 12) % 12,
      mode: modeOf(pick),
    }),

  check_chunk: ({ kind }) => answer('fair', { kind }),

  crumble_ledge: (input) => {
    const left = input.timer - input.dt
    switch (choose('crumble_ledge', input)) {
      case 'cracks': {
        return answer('cracks', {
          ...quiet,
          state: 'cracking',
          timer: ledge.crackTime,
          cracked: true,
        })
      }
      case 'stays': {
        return answer('stays', { ...quiet, state: 'whole', timer: input.timer })
      }
      case 'trembles': {
        return answer('trembles', { ...quiet, state: 'cracking', timer: left })
      }
      case 'collapses': {
        return answer('collapses', {
          ...quiet,
          state: 'fallen',
          timer: ledge.returnTime,
          collapsed: true,
        })
      }
      case 'waits': {
        return answer('waits', { ...quiet, state: 'fallen', timer: left })
      }
      case 'returns': {
        return answer('returns', { ...quiet, state: 'whole', timer: 0, restored: true })
      }
    }
  },

  break_wall: (input) =>
    choose('break_wall', input) === 'breaks' ? answer('breaks') : answer('holds'),

  touch_stone: (input) =>
    choose('touch_stone', input) === 'found' ? answer('found') : answer('hidden'),

  try_lock: (input) => {
    switch (choose('try_lock', input)) {
      case 'opens': {
        return answer('opens')
      }
      case 'advances': {
        return answer('advances', { progress: input.progress + 1 })
      }
      case 'resets': {
        return answer('resets', { progress: 0 })
      }
    }
  },

  show_lock: (input) => (choose('show_lock', input) === 'show' ? answer('show') : answer('wait')),
} satisfies DomainCore
