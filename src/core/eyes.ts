import { runOperation } from './contracts/creatures/creatures.generated'
import { Arguments } from './creatures.numbers'
import { revealAfter, revealTime } from './acts'
import { creatures } from './creatures'
import { faultOf } from './faults'
import { touchedByWave } from './hunters'
import type { Box, Eye, EyeSpot, Game, Platform, Sound, SoundSurface } from './types'

const sizes = Arguments.definitions.eye_roll.sized_by_kind
const roll = Arguments.outputs.roll_eye.rolled
export const nestRadius = sizes.nest_radius
export const eyeRadius = sizes.eye_radius

export interface EyeStep {
  eye: Eye
  sounds: readonly Sound[]
  faults: readonly string[]
}

export const createEye = (spot: EyeSpot): Eye => ({
  ...spot,
  kind: spot.nest === true ? 'nest' : 'eye',
  radius: spot.nest === true ? nestRadius : eyeRadius,
  speed: spot.nest === true ? roll.rolls_at_its_speed.nest_pace : 1,
  dir: 1,
  spin: 0,
  clatter: 0,
  revealed: 0,
})

export const groundUnder = (eye: Eye, platforms: readonly Platform[]): SoundSurface => {
  const bottom = eye.y + eye.radius
  const floor = platforms.find(
    (platform) =>
      platform.mat !== 'hazard' &&
      Math.abs(platform.y - bottom) < 2 &&
      eye.x >= platform.x &&
      eye.x <= platform.x + platform.w,
  )
  return floor?.mat === 'moss' ? 'moss' : 'stone'
}

const clatterOf = (eye: Eye, game: Game): Sound => ({
  x: eye.x,
  y: eye.y + eye.radius - 2,
  verb: 'roll',
  surface: groundUnder(eye, game.level.platforms),
  intensity: 0,
})

export const stepEye = (eye: Eye, game: Game, dt: number): EyeStep => {
  const result = runOperation(creatures, 'roll_eye', {
    kind: eye.kind,
    x: eye.x,
    radius: eye.radius,
    dir: eye.dir,
    min_x: eye.minX,
    max_x: eye.maxX,
    clatter: eye.clatter,
    dt,
  })
  if (!result.ok) return { eye, sounds: [], faults: [faultOf('roll_eye', result.failures)] }
  const { x, dir, clatter, clatters } = result.value
  const rolled: Eye = {
    ...eye,
    x,
    dir: dir === 1 ? 1 : -1,
    spin: eye.spin + (x - eye.x) / eye.radius,
  }
  const touched = touchedByWave(rolled, game.waves, game.time, dt)
  const shown = revealAfter(touched, rolled.revealed, dt)
  const moved = { ...rolled, revealed: shown.value, clatter }
  return { eye: moved, sounds: clatters ? [clatterOf(moved, game)] : [], faults: shown.faults }
}

export const eyeBox = (eye: Eye): Box => ({
  x: eye.x - eye.radius * 0.8,
  y: eye.y - eye.radius * 0.8,
  w: eye.radius * 1.6,
  h: eye.radius * 1.6,
})

export const hatch = (nest: Eye): readonly Eye[] =>
  ([-1, 1] as const).map((dir) => ({
    x: nest.x + dir * (nest.radius - sizes.hatchling_radius),
    y: nest.y + nest.radius - sizes.hatchling_radius,
    minX: nest.minX,
    maxX: nest.maxX,
    kind: 'hatchling',
    radius: sizes.hatchling_radius,
    speed: roll.rolls_at_its_speed.hatchling_pace,
    dir,
    spin: nest.spin,
    clatter: dir === 1 ? roll.clatters_steadily.seconds / 2 : 0,
    revealed: revealTime,
  }))
