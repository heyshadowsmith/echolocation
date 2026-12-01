import { touchedByWave } from './hunters'
import { tuning } from './tuning'
import type { Box, Eye, EyeSpot, Game, Platform, Sound, SoundSurface } from './types'

const eyeRadius = 12
export const nestRadius = 17
const hatchlingRadius = 7

export interface EyeStep {
  eye: Eye
  sounds: readonly Sound[]
}

export const createEye = (spot: EyeSpot): Eye => ({
  ...spot,
  radius: spot.nest === true ? nestRadius : eyeRadius,
  speed: spot.nest === true ? tuning.nestSpeed : 1,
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

const roll = (eye: Eye, dt: number): Eye => {
  const x = eye.x + eye.dir * tuning.eyeSpeed * eye.speed * dt
  const bounced = (() => {
    if (x - eye.radius <= eye.minX) return { x: eye.minX + eye.radius, dir: 1 as const }
    if (x + eye.radius >= eye.maxX) return { x: eye.maxX - eye.radius, dir: -1 as const }
    return { x, dir: eye.dir }
  })()
  return { ...eye, ...bounced, spin: eye.spin + (bounced.x - eye.x) / eye.radius }
}

export const stepEye = (eye: Eye, game: Game, dt: number): EyeStep => {
  const rolled = roll(eye, dt)
  const touched = touchedByWave(rolled, game.waves, game.time, dt)
  const revealed = touched ? tuning.hunterRevealTime : Math.max(0, rolled.revealed - dt)
  const clatter = rolled.clatter - dt
  if (clatter > 0) return { eye: { ...rolled, revealed, clatter }, sounds: [] }
  const sound: Sound = {
    x: rolled.x,
    y: rolled.y + rolled.radius - 2,
    verb: 'roll',
    surface: groundUnder(rolled, game.level.platforms),
    intensity: 0,
  }
  return { eye: { ...rolled, revealed, clatter: tuning.eyeClatter }, sounds: [sound] }
}

export const eyeBox = (eye: Eye): Box => ({
  x: eye.x - eye.radius * 0.8,
  y: eye.y - eye.radius * 0.8,
  w: eye.radius * 1.6,
  h: eye.radius * 1.6,
})

export const hatch = (nest: Eye): readonly Eye[] =>
  ([-1, 1] as const).map((dir) => ({
    x: nest.x + dir * (nest.radius - hatchlingRadius),
    y: nest.y + nest.radius - hatchlingRadius,
    minX: nest.minX,
    maxX: nest.maxX,
    radius: hatchlingRadius,
    speed: tuning.hatchlingSpeed,
    dir,
    spin: nest.spin,
    clatter: dir === 1 ? tuning.eyeClatter / 2 : 0,
    revealed: tuning.hunterRevealTime,
  }))
