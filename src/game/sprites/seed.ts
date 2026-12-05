import { shownShare } from '@/core/display'
import { handOf } from '@/core/pebbles'
import type { Game, Pebble, Player, Point } from '@/core/types'
import { effectTimes, type SeedFx } from '../effects'
import {
  coreInk,
  crackInk,
  dot,
  drawShell,
  frameOf,
  heldReach,
  line,
  random,
  ring,
  type Pair,
} from './seed-shape'

type Context = CanvasRenderingContext2D

const idleGlow = [0.35, 0.5, 0.7, 0.5] as const
const heldGlow = [0.55, 0.75, 1, 0.7] as const
const crackleGlow = [1, 0.9, 0.7, 0.5, 0.4] as const
const crackleShares = [70, 70, 80, 90, 120] as const
const grabShares = [60, 70, 80, 120] as const
const idleFrame = 0.18
const heldFrame = 0.15
const spinFrame = 0.06

const zigzag = (from: Pair, to: Pair, seed: number): readonly Pair[] =>
  Array.from({ length: 5 }, (_, index) => {
    const share = index / 4
    const jag = index === 0 || index === 4 ? 0 : (random(seed + index) - 0.5) * 5
    return [
      from[0] + (to[0] - from[0]) * share + jag,
      from[1] + (to[1] - from[1]) * share + jag * 0.3,
    ]
  })

const sparks = (
  context: Context,
  at: Point,
  { count, reach, alpha }: { count: number; reach: number; alpha: number },
) => {
  for (let index = 0; index < count; index += 1) {
    const angle = random(1 + index * 3) * Math.PI * 2
    const distance = reach * (0.6 + random(1 + index * 7) * 0.6)
    const spot = {
      x: at.x + Math.cos(angle) * distance,
      y: at.y + Math.sin(angle) * distance - reach * 0.3,
    }
    dot(context, spot, { radius: 0.9, color: crackInk, alpha })
  }
}

const crackleFrames: readonly ((context: Context, at: Point, alpha: number) => void)[] = [
  (context, at, alpha) => {
    sparks(context, at, { count: 3, reach: 6, alpha })
    context.globalAlpha = alpha
    line(context, zigzag([at.x + 7, at.y - 2], [at.x + 17, at.y - 8], 2), coreInk, 0.9)
  },
  (context, at, alpha) => {
    sparks(context, at, { count: 4, reach: 11, alpha: alpha * 0.9 })
    context.globalAlpha = alpha * 0.9
    line(context, zigzag([at.x - 7, at.y - 3], [at.x - 17, at.y - 10], 9), crackInk, 0.9)
  },
  (context, at, alpha) => {
    sparks(context, at, { count: 4, reach: 15, alpha: alpha * 0.6 })
  },
  (context, at, alpha) => {
    sparks(context, at, { count: 3, reach: 18, alpha: alpha * 0.3 })
  },
  (context, at, alpha) => {
    sparks(context, at, { count: 2, reach: 20, alpha: alpha * 0.12 })
  },
]

const crackleAt = (fx: SeedFx[], at: Point, time: number): number | undefined => {
  const near = fx.find(
    (item) =>
      item.kind === 'crackle' &&
      Math.hypot(item.x - at.x, item.y - at.y) < 30 &&
      time - item.born < effectTimes.crackleLife,
  )
  return near === undefined
    ? undefined
    : frameOf(crackleShares, (time - near.born) / effectTimes.crackleLife)
}

const drawLively = (
  context: Context,
  at: Point,
  loop: { glow: readonly number[]; every: number },
  look: { fx: SeedFx[]; time: number; alpha: number },
) => {
  const crackle = crackleAt(look.fx, at, look.time)
  const glow =
    crackle === undefined
      ? (loop.glow[Math.floor(look.time / loop.every) % loop.glow.length] ?? 0.5)
      : (crackleGlow[crackle] ?? 0.5)
  drawShell(context, at, { glow, angle: 0, alpha: look.alpha })
  if (crackle !== undefined) crackleFrames[crackle]?.(context, at, look.alpha)
}

const heldAt = (player: Player): Point => {
  const hand = handOf(player)
  return { x: hand.x + player.facing * heldReach.x, y: hand.y + heldReach.y }
}

const grabbing = (fx: SeedFx[], time: number): SeedFx | undefined =>
  fx.find((item) => item.kind === 'grab' && time - item.born < effectTimes.grabLife)

const drawGrab = (context: Context, grab: SeedFx, hand: Point, time: number) => {
  const frame = frameOf(grabShares, (time - grab.born) / effectTimes.grabLife)
  const share = [0, 0.35, 0.7, 1][frame] ?? 1
  const at = { x: grab.x + (hand.x - grab.x) * share, y: grab.y + (hand.y - grab.y) * share }
  drawShell(context, at, { glow: [0.5, 0.8, 0.9, 0.7][frame] ?? 0.7, angle: 0, alpha: 1 })
  if (frame === 1) ring(context, at, 9, 0.7)
  if (frame === 2) ring(context, at, 13, 0.35)
}

export const drawStorms = (context: Context, game: Game, fx: SeedFx[]) => {
  context.save()
  for (const storm of game.storms) {
    if (storm.state === 'lying') {
      const alpha = Math.max(0.18, shownShare(storm.revealed))
      drawLively(
        context,
        storm,
        { glow: idleGlow, every: idleFrame },
        { fx, time: game.time, alpha },
      )
    }
  }
  context.restore()
}

export const drawThrownSeed = (context: Context, pebble: Pebble) => {
  context.save()
  const speed = Math.hypot(pebble.vx, pebble.vy) || 1
  const back = { x: -pebble.vx / speed, y: -pebble.vy / speed }
  for (const step of [1, 2, 3]) {
    const jitter = (random(Math.floor(pebble.age / spinFrame) * 5 + step) - 0.5) * 3
    const spot = {
      x: pebble.x + back.x * step * 5 - back.y * jitter,
      y: pebble.y + back.y * step * 5 + back.x * jitter,
    }
    dot(context, spot, { radius: 1 - step * 0.2, color: crackInk, alpha: 0.8 - step * 0.22 })
  }
  drawShell(context, pebble, {
    glow: 0.9,
    angle: Math.floor(pebble.age / spinFrame) * (Math.PI / 2),
    alpha: 1,
  })
  context.restore()
}

export const drawHeldSeed = (
  context: Context,
  game: Game,
  look: { fx: SeedFx[]; aimed: Point | undefined },
) => {
  const { fx } = look
  const held = game.storms.some((storm) => storm.state === 'held')
  if (!held || !game.player.holding || game.status !== 'playing') return
  context.save()
  const hand = look.aimed ?? heldAt(game.player)
  const grab = grabbing(fx, game.time)
  if (grab === undefined) {
    drawLively(
      context,
      hand,
      { glow: heldGlow, every: heldFrame },
      { fx, time: game.time, alpha: 1 },
    )
  } else drawGrab(context, grab, hand, game.time)
  context.restore()
}
