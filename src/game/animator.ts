import type { Creature, Game, GameEvent } from '@/core/types'
import { effectTimes } from './effects'

export interface Moment {
  at: number
  value: number
}

export interface Remains {
  x: number
  y: number
  creature: Creature
  at: number
}

export interface Rubble {
  x: number
  y: number
  w: number
  at: number
}

export interface Shatter {
  x: number
  y: number
  w: number
  h: number
  at: number
}

export interface Anim {
  idle: number
  skid: Moment
  landed: Moment
  heardLanding: Moment
  flip: Moment
  clap: Moment
  tap: Moment
  throw: Moment
  flinch: Moment
  flap: Moment
  remains: readonly Remains[]
  rubble: readonly Rubble[]
  struck: readonly Shatter[]
  shards: readonly Shatter[]
  lastVx: number
  lastTime: number
}

const never: Moment = { at: -99, value: 0 }

export const createAnim = (): Anim => ({
  idle: 0,
  skid: never,
  landed: never,
  heardLanding: never,
  flip: never,
  clap: never,
  tap: never,
  throw: never,
  flinch: never,
  flap: never,
  remains: [],
  rubble: [],
  struck: [],
  shards: [],
  lastVx: 0,
  lastTime: 0,
})

const hear = (anim: Anim, event: Extract<GameEvent, { kind: 'sound' }>, game: Game) => {
  const at = game.time
  if (event.verb === 'landing' && game.player.grounded) {
    anim.landed = { at, value: event.radius / 330 }
  } else if (event.verb === 'landing' && event.source.heard === true) {
    anim.heardLanding = { at, value: event.radius / 330 }
  }
  if (event.verb === 'clap') anim.clap = { at, value: 1 }
  if (event.verb === 'tap') anim.tap = { at, value: 1 }
}

const remember = (anim: Anim, event: GameEvent, game: Game) => {
  const at = game.time
  if (event.kind === 'jump' && Math.abs(game.player.vx) > 150) anim.flip = { at, value: 1 }
  if (event.kind === 'throw') anim.throw = { at, value: 1 }
  if (event.kind === 'flap') anim.flap = { at, value: 1 }
  if (event.kind === 'kick') anim.flip = { at, value: 1 }
  if (event.kind === 'collapse') {
    anim.rubble = [...anim.rubble, { x: event.x, y: event.y, w: event.w, at }]
  }
  if (event.kind === 'struck') {
    anim.struck = [...anim.struck, { x: event.x, y: event.y, w: event.w, h: event.h, at }]
  }
  if (event.kind === 'opened') {
    anim.shards = [...anim.shards, { x: event.x, y: event.y, w: event.w, h: event.h, at }]
  }
  if (event.kind === 'slain') {
    anim.remains = [...anim.remains, { x: event.x, y: event.y, creature: event.creature, at }]
  }
  if (event.kind === 'alert') {
    anim.flinch = { at, value: Math.sign(event.hunter.x - game.player.x) || 1 }
  }
  if (event.kind === 'sound') hear(anim, event, game)
}

const fromPartner = (event: GameEvent): boolean =>
  event.kind === 'sound' && event.source.heard === true

export const ownEvents = (events: readonly GameEvent[]): readonly GameEvent[] =>
  events.filter((event) => !fromPartner(event))

export const partnerEvents = (events: readonly GameEvent[], seat: number): readonly GameEvent[] =>
  events.filter(
    (event) => fromPartner(event) && event.kind === 'sound' && event.source.from === seat,
  )

export const stepAnim = (anim: Anim, game: Game, dt: number) => {
  const { player } = game
  if (game.time < anim.lastTime) {
    Object.assign(anim, createAnim())
  }
  for (const event of game.events) remember(anim, event, game)
  if (player.grounded && game.time - anim.heardLanding.at < effectTimes.landingTime) {
    anim.landed = anim.heardLanding
    anim.heardLanding = never
  }
  const still = player.grounded && Math.abs(player.vx) < 5 && !player.charging && !player.aiming
  anim.idle = still ? anim.idle + dt : 0
  const braking =
    player.grounded && Math.abs(player.vx) > 90 && Math.abs(player.vx) < Math.abs(anim.lastVx) - 20
  if (braking) anim.skid = { at: game.time, value: 1 }
  if (player.grounded && game.time - anim.flip.at > effectTimes.flipTime) anim.flip = never
  const { remainsLife, rubbleLife, shardLife } = effectTimes
  anim.remains = anim.remains.filter((item) => game.time - item.at < remainsLife)
  anim.rubble = anim.rubble.filter((item) => game.time - item.at < rubbleLife)
  anim.struck = anim.struck.filter((item) =>
    game.walls.some(
      (wall) => wall.state === 'struck' && wall.platform.x === item.x && wall.platform.y === item.y,
    ),
  )
  anim.shards = anim.shards.filter((item) => game.time - item.at < shardLife)
  anim.lastVx = player.vx
  anim.lastTime = game.time
}
