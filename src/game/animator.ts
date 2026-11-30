import type { Game, GameEvent, Player, Point } from '@/core/types'
import { createRope, snapRope, stepRope, type Rope } from './cloth'

export interface Moment {
  at: number
  value: number
}

export interface Anim {
  idle: number
  skid: Moment
  landed: Moment
  flip: Moment
  clap: Moment
  tap: Moment
  throw: Moment
  flinch: Moment
  scarf: Rope
  cloak: Rope
  lastVx: number
  lastTime: number
}

const never: Moment = { at: -99, value: 0 }

const neckOf = (player: Player): Point => ({
  x: player.x + player.w / 2 - player.facing * 0.5,
  y: player.y + player.h - 21,
})

export const shoulderOf = (player: Player): Point => ({
  x: player.x + player.w / 2 - player.facing * 2,
  y: player.y + player.h - 20,
})

export const createAnim = (player: Player): Anim => ({
  idle: 0,
  skid: never,
  landed: never,
  flip: never,
  clap: never,
  tap: never,
  throw: never,
  flinch: never,
  scarf: createRope(neckOf(player), 6, 3.2),
  cloak: createRope(shoulderOf(player), 4, 3.4),
  lastVx: 0,
  lastTime: 0,
})

const remember = (anim: Anim, event: GameEvent, game: Game) => {
  const at = game.time
  if (event.kind === 'jump' && Math.abs(game.player.vx) > 150) anim.flip = { at, value: 1 }
  if (event.kind === 'throw') anim.throw = { at, value: 1 }
  if (event.kind === 'alert') {
    anim.flinch = { at, value: Math.sign(event.hunter.x - game.player.x) || 1 }
  }
  if (event.kind !== 'sound') return
  if (event.verb === 'landing') anim.landed = { at, value: event.radius / 330 }
  if (event.verb === 'clap') anim.clap = { at, value: 1 }
  if (event.verb === 'tap') anim.tap = { at, value: 1 }
}

const stepCloth = (anim: Anim, player: Player, dt: number) => {
  const sway = Math.sin(anim.lastTime * 2.3) * 2 - player.facing * 3
  stepRope(anim.scarf, neckOf(player), dt, sway)
  stepRope(anim.cloak, shoulderOf(player), dt, sway * 0.5)
}

export const stepAnim = (anim: Anim, game: Game, dt: number) => {
  const { player } = game
  if (game.time < anim.lastTime) {
    Object.assign(anim, createAnim(player))
    snapRope(anim.scarf, neckOf(player))
    snapRope(anim.cloak, shoulderOf(player))
  }
  for (const event of game.events) remember(anim, event, game)
  const still = player.grounded && Math.abs(player.vx) < 5 && !player.charging && !player.aiming
  anim.idle = still ? anim.idle + dt : 0
  const braking =
    player.grounded && Math.abs(player.vx) > 90 && Math.abs(player.vx) < Math.abs(anim.lastVx) - 20
  if (braking) anim.skid = { at: game.time, value: 1 }
  if (player.grounded && game.time - anim.flip.at > 0.1) anim.flip = never
  anim.lastVx = player.vx
  anim.lastTime = game.time
  stepCloth(anim, player, dt)
}
