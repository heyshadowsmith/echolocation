import { clamp, overlaps } from './geometry'
import { pebbleSize, tuning } from './tuning'
import { surfaceOf } from './player'
import type { Box, Chime, Platform, Pebble, Player, Point, Sound } from './types'

export interface PebbleStep {
  pebble: Pebble | undefined
  sounds: readonly Sound[]
  struck: readonly number[]
}

const boxOf = (pebble: Point): Box => ({
  x: pebble.x - pebbleSize / 2,
  y: pebble.y - pebbleSize / 2,
  w: pebbleSize,
  h: pebbleSize,
})

export const throwPebble = (player: Player, aim: Point | null): Pebble => {
  const origin = { x: player.x + player.w / 2, y: player.y + 8 }
  const raw =
    aim === null ? { x: player.facing, y: -0.75 } : { x: aim.x - origin.x, y: aim.y - origin.y }
  const length = Math.hypot(raw.x, raw.y) || 1
  return {
    ...origin,
    vx: (raw.x / length) * tuning.pebbleSpeed,
    vy: (raw.y / length) * tuning.pebbleSpeed,
    bounces: 0,
    age: 0,
  }
}

const impactSound = (pebble: Pebble, platform: Platform, speed: number): Sound => ({
  x: pebble.x,
  y: pebble.y,
  verb: 'pebble',
  surface: surfaceOf(platform),
  intensity: clamp(speed / tuning.pebbleImpactScale, 0, 1),
})

interface Axis {
  position: 'x' | 'y'
  velocity: 'vx' | 'vy'
}

const bounceAxis = (
  step: { pebble: Pebble; sounds: readonly Sound[] },
  platforms: readonly Platform[],
  axis: Axis,
  dt: number,
): { pebble: Pebble; sounds: readonly Sound[] } => {
  const moved = {
    ...step.pebble,
    [axis.position]: step.pebble[axis.position] + step.pebble[axis.velocity] * dt,
  }
  const hit = platforms.find((platform) => overlaps(boxOf(moved), platform))
  if (hit === undefined) return { ...step, pebble: moved }
  const speed = Math.abs(step.pebble[axis.velocity])
  const bounced: Pebble =
    axis.velocity === 'vx'
      ? { ...step.pebble, vx: -step.pebble.vx * tuning.pebbleRestitution }
      : { ...step.pebble, vy: -step.pebble.vy * tuning.pebbleRestitution, vx: step.pebble.vx * 0.8 }
  const counted = { ...bounced, bounces: bounced.bounces + 1 }
  return { pebble: counted, sounds: [...step.sounds, impactSound(moved, hit, speed)] }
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
  const falling = { ...pebble, vy: pebble.vy + tuning.pebbleGravity * dt, age: pebble.age + dt }
  const alongX = bounceAxis(
    { pebble: falling, sounds: [] },
    platforms,
    { position: 'x', velocity: 'vx' },
    dt,
  )
  const { pebble: moved, sounds } = bounceAxis(
    alongX,
    platforms,
    { position: 'y', velocity: 'vy' },
    dt,
  )
  const struck = strikes(moved, chimes)
  const spent =
    struck.length > 0 || moved.bounces >= tuning.pebbleMaxBounces || moved.age >= tuning.pebbleLife
  return { pebble: spent ? undefined : moved, sounds, struck }
}
