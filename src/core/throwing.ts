import { stepPebble, throwPebble } from './pebbles'
import { tuning } from './tuning'
import type { Chime, Controls, Pebble, Platform, Player, Point } from './types'

export interface AimStep {
  player: Player
  thrown: Pebble | undefined
}

const previewFrames = 75
const previewEvery = 3

export const defaultAim = (player: Player): Point => ({ x: player.facing, y: -0.75 })

export const steeringOf = (player: Player, controls: Controls): Controls =>
  player.aiming ? { ...controls, left: false, right: false, jump: false } : controls

const facingFor = (player: Player, aim: Point): 1 | -1 => {
  if (aim.x > 0.1) return 1
  return aim.x < -0.1 ? -1 : player.facing
}

const hold = (player: Player, controls: Controls): AimStep => {
  if (player.aiming) {
    const aim = controls.aim ?? player.aim
    return { player: { ...player, aim, facing: facingFor(player, aim) }, thrown: undefined }
  }
  if (player.cooldown > 0) return { player, thrown: undefined }
  const aim = controls.aim ?? defaultAim(player)
  return {
    player: { ...player, aiming: true, aim, facing: facingFor(player, aim) },
    thrown: undefined,
  }
}

export const stepAim = (player: Player, controls: Controls): AimStep => {
  if (controls.pebble) return hold(player, controls)
  if (!player.aiming) return { player, thrown: undefined }
  return { player: { ...player, aiming: false }, thrown: throwPebble(player, player.aim) }
}

interface Flight {
  pebble: Pebble | undefined
  points: readonly Point[]
}

export const pebblePath = (
  player: Player,
  platforms: readonly Platform[],
  chimes: readonly Chime[],
): readonly Point[] =>
  Array.from({ length: previewFrames }).reduce<Flight>(
    (flight, _, index) => {
      if (flight.pebble === undefined) return flight
      const step = stepPebble(flight.pebble, platforms, chimes, 1 / 60)
      const landed = step.sounds.length > 0 || step.pebble === undefined
      const next = step.pebble ?? flight.pebble
      const sampled = landed || index % previewEvery === previewEvery - 1
      return {
        pebble: landed ? undefined : step.pebble,
        points: sampled ? [...flight.points, { x: next.x, y: next.y }] : flight.points,
      }
    },
    { pebble: throwPebble(player, player.aim), points: [] },
  ).points

export const cooledDown = (player: Player, thrown: boolean, dt: number): number =>
  thrown ? tuning.pebbleCooldown : Math.max(0, player.cooldown - dt)
