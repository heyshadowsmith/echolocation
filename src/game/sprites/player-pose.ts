import { overlaps } from '@/core/geometry'
import { runShare } from '@/core/display'
import type { Game, Player } from '@/core/types'
import type { Anim, Moment } from '../animator'

type ArmMode =
  | 'swing'
  | 'charge'
  | 'yell'
  | 'throw'
  | 'aim'
  | 'flail'
  | 'ears'
  | 'flinch'
  | 'balance'
  | 'stretch'
  | 'cling'
  | 'hold'
  | 'windup'

export interface Pose {
  time: number
  speed: number
  stride: number
  bob: number
  grounded: boolean
  crouch: number
  lean: number
  tilt: number
  spin: number
  tuck: number
  squash: number
  stretch: number
  look: number
  sneak: boolean
  beat: number
  cling: boolean
  arms: ArmMode
}

const since = (game: Game, moment: Moment): number => game.time - moment.at

const fresh = (game: Game, moment: Moment, length: number): number => {
  const age = since(game, moment)
  return age >= 0 && age < length ? 1 - age / length : 0
}

const nearRingingChime = (game: Game): boolean =>
  game.chimes.some(
    (chime) =>
      chime.remaining > 0 && Math.hypot(chime.x - game.player.x, chime.y - game.player.y) < 220,
  )

const atEdge = (game: Game): boolean => {
  const { player } = game
  const front = player.facing > 0 ? player.x + player.w + 2 : player.x - 4
  const probe = { x: front, y: player.y + player.h + 2, w: 2, h: 4 }
  return (
    player.grounded &&
    game.level.platforms.every(
      (platform) => platform.mat === 'hazard' || !overlaps(probe, platform),
    )
  )
}

const heldArms = (player: Player): ArmMode | undefined => {
  if (player.aiming) return player.holding ? 'windup' : 'aim'
  if (player.charging) return 'charge'
  return player.cling === 0 ? undefined : 'cling'
}

const armsOf = (game: Game, anim: Anim): ArmMode => {
  const { player } = game
  const held = heldArms(player)
  if (held !== undefined) return held
  if (player.holding) return 'hold'
  if (fresh(game, anim.throw, 0.3) > 0) return 'throw'
  if (fresh(game, anim.yell, 0.3) > 0) return 'yell'
  if (fresh(game, anim.flinch, 0.5) > 0) return 'flinch'
  if (nearRingingChime(game)) return 'ears'
  if (!player.grounded && player.vy > 650 && anim.flip.value === 0) return 'flail'
  if (anim.idle > 0.15 && atEdge(game)) return 'balance'
  const cycle = anim.idle % 9
  return anim.idle > 6 && cycle > 6.4 && cycle < 7.6 ? 'stretch' : 'swing'
}

const spinOf = (game: Game, anim: Anim): number => {
  if (anim.flip.value === 0) return 0
  const progress = Math.min(1, since(game, anim.flip) / 0.5)
  return -Math.PI * 2 * (1 - (1 - progress) ** 2)
}

const idleBob = (anim: Anim, time: number): number =>
  anim.idle > 1.2 ? Math.abs(Math.sin(time * 5)) * 1.2 : Math.sin(time * 2.2) * 0.4

const lookOf = (anim: Anim, game: Game): number => {
  const cycle = anim.idle % 5
  if (fresh(game, anim.flinch, 0.5) > 0) return anim.flinch.value * game.player.facing
  return anim.idle > 2 && cycle > 2.5 && cycle < 3.2 ? -1 : 1
}

const crouchOf = (game: Game, anim: Anim, player: Player): number => {
  if (game.status === 'dead') return Math.min(1, game.statusTime * 3)
  const landing = fresh(game, anim.landed, 0.3) * (0.3 + anim.landed.value * 0.7)
  const skid = fresh(game, anim.skid, 0.25) * 0.5
  const sneak = player.grounded && player.ground === 'moss' ? 0.35 : 0
  const flinch = fresh(game, anim.flinch, 0.5) * 0.6
  return Math.min(1, Math.max(landing, skid, sneak, flinch))
}

export const poseOf = (game: Game, anim: Anim): Pose => {
  const { player } = game
  const speed = runShare(player.vx)
  const sneak = player.grounded && player.ground === 'moss'
  const pace = sneak ? { wave: 6, size: 0.6 } : { wave: 9, size: 1 }
  const stride = player.grounded ? Math.sin(player.x / pace.wave) * speed * pace.size : 0
  const cycle = anim.idle % 5
  const landed = fresh(game, anim.landed, 0.35)
  return {
    time: game.time,
    speed,
    stride,
    bob: Math.abs(stride) * 1.4 + idleBob(anim, game.time),
    grounded: player.grounded,
    crouch: crouchOf(game, anim, player),
    lean:
      (player.cling === 0 ? 0 : 0.12) +
      speed * 0.18 -
      fresh(game, anim.skid, 0.25) * 0.35 -
      fresh(game, anim.yell, 0.3) * 0.2,
    tilt: anim.idle > 2 && cycle > 3.6 && cycle < 4.4 ? 0.35 : 0,
    spin: spinOf(game, anim),
    tuck: anim.flip.value > 0 ? Math.sin(Math.min(1, since(game, anim.flip) / 0.5) * Math.PI) : 0,
    squash: landed * (0.15 + anim.landed.value * 0.25),
    stretch: player.vy < 0 ? Math.min(0.16, -player.vy / 4200) : 0,
    look: lookOf(anim, game),
    sneak,
    beat: fresh(game, anim.flap, 0.4),
    cling: player.cling !== 0,
    arms: armsOf(game, anim),
  }
}
