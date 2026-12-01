import { overlaps } from './geometry'
import { tuning } from './tuning'
import type { Controls, Platform, Player, Sound, SoundSurface } from './types'

export interface Wall {
  side: -1 | 0 | 1
  surface: SoundSurface
}

const none: Wall = { side: 0, surface: 'air' }

const reach = 2

const touching = (player: Player, solids: readonly Platform[], side: -1 | 1): Wall | undefined => {
  const probe = {
    x: side === 1 ? player.x + player.w : player.x - reach,
    y: player.y + 4,
    w: reach,
    h: player.h - 8,
  }
  const solid = solids.find((platform) => overlaps(probe, platform))
  return solid === undefined
    ? undefined
    : { side, surface: solid.mat === 'moss' ? 'moss' : 'stone' }
}

export const wallBeside = (player: Player, solids: readonly Platform[]): Wall =>
  player.grounded ? none : (touching(player, solids, 1) ?? touching(player, solids, -1) ?? none)

const falling = (player: Player, wall: Wall): boolean =>
  player.cling === wall.side || player.vy > tuning.wallKickFall

export const canKick = (player: Player, wall: Wall): boolean =>
  wall.side !== 0 && !player.grounded && falling(player, wall)

export const kickOff = (player: Player, wall: Wall): Player => ({
  ...player,
  vy: -tuning.wallKickSpeed,
  vx: -wall.side * tuning.wallKickPush,
  facing: wall.side === 1 ? -1 : 1,
  flapped: false,
  buffer: 0,
  lock: tuning.wallKickLock,
  cling: 0,
})

export const slideDown = (player: Player, controls: Controls, wall: Wall): Player => {
  const pushing = Number(controls.right) - Number(controls.left) === wall.side
  const clinging = wall.side !== 0 && pushing && player.vy > 0 && falling(player, wall)
  return clinging
    ? { ...player, vy: Math.min(player.vy, tuning.wallSlideSpeed), cling: wall.side }
    : { ...player, cling: 0 }
}

export const kickSound = (player: Player, wall: Wall): Sound => ({
  x: wall.side === 1 ? player.x + player.w : player.x,
  y: player.y + player.h / 2,
  verb: 'landing',
  surface: wall.surface,
  intensity: 0,
})
