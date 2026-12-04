import { bounceOff, dropPebble, retires, throwAlong } from './acts'
import type { Judged } from './faults'
import { overlaps } from './geometry'
import { bodySizes } from './hunters'
import { surfaceOf } from './walls'
import type { Box, Chime, Platform, Pebble, Player, Point, Sound } from './types'

export interface PebbleStep {
  pebble: Pebble | undefined
  sounds: readonly Sound[]
  struck: readonly number[]
  faults: readonly string[]
}

const pebbleSize = bodySizes.pebble.w

export const pebbleBox = (pebble: Point): Box => ({
  x: pebble.x - pebbleSize / 2,
  y: pebble.y - pebbleSize / 2,
  w: pebbleSize,
  h: pebbleSize,
})

export const handOf = (player: Player): Point => ({ x: player.x + player.w / 2, y: player.y + 8 })

export const throwPebble = (player: Player, direction: Point, seed = false): Judged<Pebble> => {
  const speed = throwAlong(direction)
  return {
    value: { ...handOf(player), vx: speed.value.x, vy: speed.value.y, bounces: 0, age: 0, seed },
    faults: speed.faults,
  }
}

const impactSound = (pebble: Pebble, platform: Platform, intensity: number): Sound => ({
  x: pebble.x,
  y: pebble.y,
  verb: 'pebble',
  surface: surfaceOf(platform),
  intensity,
})

interface Flight {
  pebble: Pebble
  sounds: readonly Sound[]
  faults: readonly string[]
}

interface Axis {
  position: 'x' | 'y'
  velocity: 'vx' | 'vy'
}

const bounceAxis = (
  step: Flight,
  platforms: readonly Platform[],
  axis: Axis,
  dt: number,
): Flight => {
  const moved = {
    ...step.pebble,
    [axis.position]: step.pebble[axis.position] + step.pebble[axis.velocity] * dt,
  }
  const hit = platforms.find((platform) => overlaps(pebbleBox(moved), platform))
  if (hit === undefined) return { ...step, pebble: moved }
  const alongX = axis.velocity === 'vx'
  const speed = step.pebble[axis.velocity]
  const across = alongX ? step.pebble.vy : step.pebble.vx
  const bounce = bounceOff(alongX ? 'x' : 'y', speed, across)
  const bounced: Pebble = alongX
    ? { ...step.pebble, vx: bounce.value.speed, vy: bounce.value.across }
    : { ...step.pebble, vy: bounce.value.speed, vx: bounce.value.across }
  return {
    pebble: { ...bounced, bounces: bounced.bounces + 1 },
    sounds: [...step.sounds, impactSound(step.pebble, hit, bounce.value.intensity)],
    faults: [...step.faults, ...bounce.faults],
  }
}

const strikes = (pebble: Pebble, chimes: readonly Chime[]): readonly number[] =>
  chimes.flatMap((chime, index) =>
    Math.hypot(chime.x - pebble.x, chime.y - pebble.y) <= chime.radius + pebbleSize ? [index] : [],
  )

export const stepPebble = (
  pebble: Pebble,
  platforms: readonly Platform[],
  chimes: readonly Chime[],
  dt: number,
): PebbleStep => {
  const drop = dropPebble(pebble.vy, dt)
  const falling = { ...pebble, vy: drop.value, age: pebble.age + dt }
  const alongX = bounceAxis(
    { pebble: falling, sounds: [], faults: drop.faults },
    platforms,
    { position: 'x', velocity: 'vx' },
    dt,
  )
  const {
    pebble: moved,
    sounds,
    faults,
  } = bounceAxis(alongX, platforms, { position: 'y', velocity: 'vy' }, dt)
  const struck = strikes(moved, chimes)
  const spent = retires({ bounces: moved.bounces, age: moved.age, struck: struck.length > 0 })
  return {
    pebble: spent.value ? undefined : moved,
    sounds,
    struck,
    faults: [...faults, ...spent.faults],
  }
}
