import * as v from 'valibot'
import { promises } from '@/core/party.promises'
import type { PartyMessage } from '@/core/types'

const finite = v.pipe(v.number(), v.finite())
const side = v.picklist([-1, 1] as const)
const point = { x: finite, y: finite }

const verb = v.picklist([
  'footstep',
  'landing',
  'tap',
  'clap',
  'pebble',
  'chime',
  'roll',
  'flap',
  'cry',
  'crack',
] as const)

const sound = v.object({
  ...point,
  verb,
  surface: v.picklist(['stone', 'moss', 'air'] as const),
  intensity: finite,
  echo: v.exactOptional(v.boolean()),
})

const pose = v.object({
  ...point,
  vx: finite,
  vy: finite,
  facing: side,
  grounded: v.boolean(),
  cling: v.picklist([-1, 0, 1] as const),
  aiming: v.boolean(),
  aim: v.object(point),
  charging: v.boolean(),
  charge: finite,
  alive: v.boolean(),
  home: v.boolean(),
  footing: v.exactOptional(v.object(point)),
})

const pebble = v.object({ ...point, vx: finite, vy: finite, bounces: finite, age: finite })

const hunter = v.object({
  ...point,
  w: finite,
  h: finite,
  minX: finite,
  maxX: finite,
  dir: side,
  mode: v.picklist(['patrol', 'charge', 'search'] as const),
  targetX: finite,
  timer: finite,
  revealed: finite,
})

const eye = v.object({
  ...point,
  minX: finite,
  maxX: finite,
  nest: v.exactOptional(v.literal(true)),
  kind: v.picklist(['eye', 'nest', 'hatchling'] as const),
  radius: finite,
  speed: finite,
  dir: side,
  spin: finite,
  clatter: finite,
  revealed: finite,
})

const spider = v.object({
  ...point,
  side,
  minY: finite,
  maxY: finite,
  dir: side,
  mode: v.picklist(['crawl', 'rush', 'wait'] as const),
  targetY: finite,
  timer: finite,
  revealed: finite,
})

const chime = v.object({
  ...point,
  radius: finite,
  remaining: finite,
  pulseTimer: finite,
  revealed: finite,
})

const ledge = v.object({
  state: v.picklist(['whole', 'cracking', 'fallen'] as const),
  timer: finite,
})

const message = v.variant('kind', [
  v.object({
    kind: v.literal('hello'),
    version: finite,
    start: v.exactOptional(
      v.object({
        seed: finite,
        depth: finite,
        mode: v.picklist(['descent', 'random'] as const),
      }),
    ),
    pose: v.exactOptional(pose),
    name: v.exactOptional(v.pipe(v.string(), v.maxLength(promises.longestName))),
  }),
  v.object({ kind: v.literal('pose'), pose }),
  v.object({ kind: v.literal('sounds'), sounds: v.array(sound) }),
  v.object({ kind: v.literal('throw'), pebble }),
  v.object({
    kind: v.literal('world'),
    world: v.object({
      seq: finite,
      level: v.string(),
      hunters: v.array(hunter),
      eyes: v.array(eye),
      spiders: v.array(spider),
      chimes: v.array(chime),
      ledges: v.array(ledge),
      stones: v.array(v.object({ ...point, found: v.boolean(), revealed: finite })),
      walls: v.array(v.boolean()),
      locks: v.array(v.object({ open: v.boolean(), progress: finite, shown: v.boolean() })),
    }),
  }),
  v.object({ kind: v.literal('advance'), depth: finite, won: v.boolean() }),
])

export const parseMessage = (data: unknown): PartyMessage | undefined => {
  const result = v.safeParse(message, data)
  return result.success ? result.output : undefined
}
