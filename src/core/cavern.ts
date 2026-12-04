import {
  answer,
  choose,
  type ChunkKind,
  type DomainCore,
} from './contracts/cavern/cavern.generated'
import { promises } from './cavern.promises'
import { tunings } from './cavern.tunings'
const { chunks, ledge, wall } = tunings
const { earlyDepth: early, deepDepth: deep } = promises

const kinds = Object.keys(tunings.weights) as readonly ChunkKind[]
const among = (list: readonly string[], kind: ChunkKind): boolean => list.includes(kind)

const opened = (kind: ChunkKind, depth: number): boolean =>
  !(depth < early && among(promises.earlyKinds, kind)) &&
  !(depth < deep && among(promises.deepKinds, kind))

const anchored = (kind: ChunkKind, place: Place): boolean =>
  (place.depth >= promises.anchorDepth && place.index === Math.floor(place.count / 2)) ===
  among(promises.anchorKinds, kind)

interface Place {
  depth: number
  index: number
  count: number
}

const fits = (kind: ChunkKind, place: Place): boolean => {
  const { index, count } = place
  const paced =
    index === 0 || index === count - 1
      ? among(promises.calmKinds, kind)
      : (index === count - 2) === among(promises.peakKinds, kind)
  return paced && anchored(kind, place)
}

type Theme = (typeof promises.themes)[number]

const exits = ['right', 'up', 'down'] as const

const exitFrom = (depth: number, pick: number): (typeof exits)[number] => {
  const open = depth >= promises.anchorDepth ? exits : (['right'] as const)
  const total = open.reduce((sum, way) => sum + tunings.exits[way], 0)
  return open.reduce<{ way: (typeof exits)[number]; sum: number }>(
    (state, way) =>
      state.sum <= pick * total ? { way, sum: state.sum + tunings.exits[way] } : state,
    { way: 'right', sum: 0 },
  ).way
}

const sizeAt = (sizes: readonly number[], depth: number): number =>
  sizes[Math.min(depth, sizes.length) - 1] as number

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
const still = { struck: false, shattered: false, wipes_ink: false }

export const cavern = {
  choose_chunk: ({ depth, count, index, pick }) =>
    answer('chunk', {
      kind: pickFrom(
        kinds.filter((kind) => opened(kind, depth) && fits(kind, { depth, index, count })),
        pick,
      ),
    }),

  choose_branch: ({ depth, pick }) =>
    answer('chunk', {
      kind: pickFrom(
        kinds.filter((kind) => opened(kind, depth) && among(promises.twoWayKinds, kind)),
        pick,
      ),
    }),

  size_maze: ({ depth }) =>
    answer('maze_size', {
      columns: sizeAt(promises.mazeColumns, depth),
      rows: sizeAt(promises.mazeRows, depth),
      loops: sizeAt(promises.mazeLoops, depth),
    }),

  check_maze: ({ route }) => answer('maze_fair', { route }),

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

  shatter_wall: (input) => {
    switch (choose('shatter_wall', input)) {
      case 'struck': {
        return answer('struck', { ...still, state: 'struck', timer: wall.shakeTime, struck: true })
      }
      case 'stands': {
        return answer('stands', { ...still, state: 'whole', timer: input.timer })
      }
      case 'shakes': {
        return answer('shakes', { ...still, state: 'struck', timer: input.timer - input.dt })
      }
      case 'shatters': {
        return answer('shatters', {
          ...still,
          state: 'open',
          timer: 0,
          shattered: true,
          wipes_ink: true,
        })
      }
      case 'stays_open': {
        return answer('stays_open', { ...still, state: 'open', timer: input.timer })
      }
    }
  },

  touch_stone: (input) =>
    choose('touch_stone', input) === 'found' ? answer('found') : answer('hidden'),

  take_flare: (input) => {
    const chosen = choose('take_flare', input)
    if (chosen === 'lights') return answer('lights')
    return chosen === 'spent' ? answer('spent') : answer('waits')
  },

  read_hint: (input) =>
    choose('read_hint', input) === 'shown' ? answer('shown') : answer('hidden'),

  theme_of_depth: ({ depth }) =>
    answer('cavern_theme', {
      theme: promises.themes[(depth - 1) % promises.themes.length] as Theme,
    }),

  choose_exit: ({ depth, pick }) => answer('exit_way', { direction: exitFrom(depth, pick) }),

  check_exit: ({ direction }) => answer('exit_reached', { direction }),
} satisfies DomainCore
