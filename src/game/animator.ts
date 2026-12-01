import type { Creature, Game, GameEvent } from '@/core/types'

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

export const remainsLife = 1.6

export interface Rubble {
  x: number
  y: number
  w: number
  at: number
}

export const rubbleLife = 1.2

export interface Anim {
  idle: number
  skid: Moment
  landed: Moment
  flip: Moment
  clap: Moment
  tap: Moment
  throw: Moment
  flinch: Moment
  flap: Moment
  remains: readonly Remains[]
  rubble: readonly Rubble[]
  lastVx: number
  lastTime: number
}

const never: Moment = { at: -99, value: 0 }

export const createAnim = (): Anim => ({
  idle: 0,
  skid: never,
  landed: never,
  flip: never,
  clap: never,
  tap: never,
  throw: never,
  flinch: never,
  flap: never,
  remains: [],
  rubble: [],
  lastVx: 0,
  lastTime: 0,
})

const remember = (anim: Anim, event: GameEvent, game: Game) => {
  const at = game.time
  if (event.kind === 'jump' && Math.abs(game.player.vx) > 150) anim.flip = { at, value: 1 }
  if (event.kind === 'throw') anim.throw = { at, value: 1 }
  if (event.kind === 'flap') anim.flap = { at, value: 1 }
  if (event.kind === 'kick') anim.flip = { at, value: 1 }
  if (event.kind === 'collapse') {
    anim.rubble = [...anim.rubble, { x: event.x, y: event.y, w: event.w, at }]
  }
  if (event.kind === 'slain') {
    anim.remains = [...anim.remains, { x: event.x, y: event.y, creature: event.creature, at }]
  }
  if (event.kind === 'alert') {
    anim.flinch = { at, value: Math.sign(event.hunter.x - game.player.x) || 1 }
  }
  if (event.kind !== 'sound') return
  if (event.verb === 'landing' && game.player.grounded) {
    anim.landed = { at, value: event.radius / 330 }
  }
  if (event.verb === 'clap') anim.clap = { at, value: 1 }
  if (event.verb === 'tap') anim.tap = { at, value: 1 }
}

export const stepAnim = (anim: Anim, game: Game, dt: number) => {
  const { player } = game
  if (game.time < anim.lastTime) {
    Object.assign(anim, createAnim())
  }
  for (const event of game.events) remember(anim, event, game)
  const still = player.grounded && Math.abs(player.vx) < 5 && !player.charging && !player.aiming
  anim.idle = still ? anim.idle + dt : 0
  const braking =
    player.grounded && Math.abs(player.vx) > 90 && Math.abs(player.vx) < Math.abs(anim.lastVx) - 20
  if (braking) anim.skid = { at: game.time, value: 1 }
  if (player.grounded && game.time - anim.flip.at > 0.1) anim.flip = never
  anim.remains = anim.remains.filter((item) => game.time - item.at < remainsLife)
  anim.rubble = anim.rubble.filter((item) => game.time - item.at < rubbleLife)
  anim.lastVx = player.vx
  anim.lastTime = game.time
}
