import { overlaps } from './geometry'
import type { Platform, Player, Sound, SoundSurface } from './types'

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

export const kickSound = (player: Player, wall: Wall): Sound => ({
  x: wall.side === 1 ? player.x + player.w : player.x,
  y: player.y + player.h / 2,
  verb: 'landing',
  surface: wall.surface,
  intensity: 0,
})
