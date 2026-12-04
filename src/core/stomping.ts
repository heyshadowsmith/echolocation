import { runOperation } from './contracts/creatures/creatures.generated'
import { creatures } from './creatures'
import { tunings } from './creatures.tunings'
import { eyeBox } from './eyes'
import { faultOf, violationsOf } from './faults'
import { centerOf, overlaps } from './geometry'
import { cryOf, remove, type Kill } from './slaying'
import { emitSound } from './sounds'
import { spiderBox, spiderCenter } from './spiders'
import type { Box, Game, GameEvent, Point } from './types'

interface Under {
  kill: Kill
  depth: number
}

const underOf = (kill: Kill, box: Box, body: Box): readonly Under[] =>
  overlaps(body, box) ? [{ kill, depth: body.y + body.h - box.y }] : []

const creaturesUnder = (game: Game, body: Box): readonly Under[] => [
  ...game.hunters.flatMap((hunter, index) =>
    underOf({ creature: 'hunter', kind: 'hunter', index, at: centerOf(hunter) }, hunter, body),
  ),
  ...game.eyes.flatMap((eye, index) =>
    underOf(
      { creature: 'eye', kind: eye.kind, index, at: { x: eye.x, y: eye.y } },
      eyeBox(eye),
      body,
    ),
  ),
  ...game.spiders.flatMap((spider, index) =>
    underOf(
      { creature: 'spider', kind: 'spider', index, at: spiderCenter(spider) },
      spiderBox(spider),
      body,
    ),
  ),
]

const shallowest = (found: readonly Under[]): Under | undefined =>
  found.reduce<Under | undefined>(
    (best, item) => (best === undefined || item.depth < best.depth ? item : best),
    undefined,
  )

export interface Stomp {
  game: Game
  rise: number | undefined
}

export const stompUnder = (game: Game, body: Box, fall: number): Stomp => {
  const under = fall > 0 ? shallowest(creaturesUnder(game, body)) : undefined
  if (under === undefined) return { game, rise: undefined }
  const { kill, depth } = under
  const result = runOperation(creatures, 'stomp_creature', {
    creature: kill.kind,
    fall_speed: fall,
    depth,
    reach: tunings.stomp.reach,
  })
  if (!result.ok) {
    const faults = violationsOf([faultOf('stomp_creature', result.failures)])
    return { game: { ...game, events: [...game.events, ...faults] }, rise: undefined }
  }
  if (result.output === 'missed') return { game, rise: undefined }
  const removed = remove(game, kill, result.output === 'burst')
  const events: readonly GameEvent[] = [
    { kind: 'slain', creature: kill.creature, ...kill.at },
    { kind: 'stomp', x: body.x, y: body.y, fall },
  ]
  const slain = { ...removed, events: [...removed.events, ...events] }
  return { game: emitSound(slain, cryOf(kill)), rise: result.value.rise }
}

export const stompCreatures = (game: Game): Game => {
  const { player } = game
  const stomp = stompUnder(game, player, player.vy)
  if (stomp.rise === undefined) return stomp.game
  return {
    ...stomp.game,
    player: { ...stomp.game.player, vy: stomp.rise, grounded: false, flapped: false },
  }
}

export const catchStomp = (game: Game, pose: Point, fall: number): Game =>
  game.party?.runsWorld === false
    ? game
    : stompUnder(game, { ...game.player, x: pose.x, y: pose.y }, fall).game
