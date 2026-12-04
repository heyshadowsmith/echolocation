import { coolArm, faceAim, throwsSeed } from './acts'
import type { Judged } from './faults'
import { stepPebble, throwPebble } from './pebbles'
import type { Chime, Controls, Pebble, Platform, Player, Point } from './types'

export interface AimStep {
  player: Player
  thrown: Pebble | undefined
  faults: readonly string[]
}

const previewFrames = 75
const previewEvery = 3

export const defaultAim = (player: Player): Point => ({ x: player.facing, y: -0.75 })

export const steeringOf = (player: Player, controls: Controls): Controls =>
  player.aiming ? { ...controls, left: false, right: false } : controls

const hold = (player: Player, controls: Controls): AimStep => {
  if (!player.aiming && player.cooldown > 0) return { player, thrown: undefined, faults: [] }
  const aim = controls.aim ?? (player.aiming ? player.aim : defaultAim(player))
  const facing = faceAim(aim, player.facing)
  return {
    player: { ...player, aiming: true, aim, facing: facing.value },
    thrown: undefined,
    faults: facing.faults,
  }
}

export const stepAim = (player: Player, controls: Controls): AimStep => {
  if (controls.pebble) return hold(player, controls)
  if (!player.aiming) return { player, thrown: undefined, faults: [] }
  const seed = throwsSeed(player.holding)
  const thrown = throwPebble(player, player.aim, seed.value)
  return {
    player: { ...player, aiming: false, holding: player.holding && !seed.value },
    thrown: thrown.value,
    faults: [...seed.faults, ...thrown.faults],
  }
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
    { pebble: throwPebble(player, player.aim).value, points: [] },
  ).points

export const cooledDown = (player: Player, thrown: boolean, dt: number): Judged<number> =>
  coolArm(thrown, player.cooldown, dt)
