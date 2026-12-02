import {
  answer,
  choose,
  type ChunkKind,
  type DomainCore,
} from './contracts/cavern/cavern.generated'
import { Arguments } from './cavern.numbers'
const { outputs } = Arguments
const { early, deep } = outputs.choose_chunk.chunk.opens_gently
const count = outputs.count_chunks.chunk_count.grows_with_depth
const ledge = outputs.crumble_ledge

const weightsFor = (depth: number, index: number): readonly (readonly [ChunkKind, number])[] => {
  const hard = Math.min(1, depth / 5)
  const later = index > 0
  return [
    ['run', 3],
    ['pit', 3],
    ['stones', 2 + hard * 2],
    ['moss', 1.5],
    ['gauntlet', depth >= early ? 1 + hard : 0],
    ['hunter', depth >= early && later ? 1 + depth * 0.3 : 0],
    ['eye', later ? 1.4 : 0],
    ['descend', 2.4],
    ['climb', 1.2],
    ['chasm', later ? 1.2 : 0],
    ['ledge', later ? 1.2 : 0],
    ['shaft', later ? 1 : 0],
    ['tower', depth >= deep && later ? 0.8 : 0],
    ['well', depth >= early && later ? 0.8 : 0],
    ['crumble', depth >= early ? 1 : 0],
  ]
}

const pickFrom = (weights: readonly (readonly [ChunkKind, number])[], pick: number): ChunkKind => {
  const target = pick * weights.reduce((sum, [, weight]) => sum + weight, 0)
  return weights.reduce<{ kind: ChunkKind; sum: number }>(
    (state, [kind, weight]) => (state.sum <= target ? { kind, sum: state.sum + weight } : state),
    { kind: 'run', sum: 0 },
  ).kind
}

const modeOf = (pick: number): 'minor' | 'dorian' | 'phrygian' => {
  if (pick < 1 / 3) return 'minor'
  return pick < 2 / 3 ? 'dorian' : 'phrygian'
}

const quiet = { cracked: false, collapsed: false, restored: false }

export const cavern = {
  choose_chunk: ({ depth, index, pick }) =>
    answer('chunk', { kind: pickFrom(weightsFor(depth, index), pick) }),

  count_chunks: ({ depth }) =>
    answer('chunk_count', { chunks: Math.min(count.most, count.first + depth) }),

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
          timer: ledge.cracks.cracks_under_the_player.crack_time,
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
          timer: ledge.collapses.collapses_for_a_while.return_time,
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
} satisfies DomainCore
