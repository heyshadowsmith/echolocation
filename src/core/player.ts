import { overlaps } from './geometry'
import { playerSize, tuning } from './tuning'
import type { Controls, Platform, Player, Point, Sound, SoundSurface } from './types'
import { runOperation, type OperationResult } from './contract/movement/domain.generated'
import { movement } from './movement'
import { kickSound, wallBeside, type Wall } from './walls'

export interface PlayerStep {
  player: Player
  sounds: readonly Sound[]
  jumped: boolean
  flapped: boolean
  kicked: boolean
  faults: readonly string[]
}

export const createPlayer = (spawn: Point): Player => ({
  x: spawn.x,
  y: spawn.y,
  w: playerSize.w,
  h: playerSize.h,
  vx: 0,
  vy: 0,
  facing: 1,
  grounded: false,
  ground: 'air',
  coyote: 0,
  buffer: 0,
  charge: 0,
  charging: false,
  jumpHeld: false,
  flapped: false,
  lock: 0,
  cling: 0,
  aiming: false,
  aim: { x: 1, y: -0.75 },
  cooldown: 0,
})

export const surfaceOf = (platform: Platform): SoundSurface =>
  platform.mat === 'moss' ? 'moss' : 'stone'

const solidsOf = (platforms: readonly Platform[]): readonly Platform[] =>
  platforms.filter((platform) => platform.mat !== 'hazard')

const facingOf = (player: Player, vx: number): 1 | -1 => {
  if (vx > 1) return 1
  return vx < -1 ? -1 : player.facing
}

const moveX = (player: Player, solids: readonly Platform[], dt: number): Player =>
  solids.reduce<Player>(
    (body, solid) => {
      if (!overlaps(body, solid)) return body
      return {
        ...body,
        x: body.vx > 0 ? solid.x - body.w : solid.x + solid.w,
        vx: 0,
      }
    },
    { ...player, x: player.x + player.vx * dt },
  )

const moveY = (player: Player, solids: readonly Platform[], dt: number): Player =>
  solids.reduce<Player>(
    (body, solid) => {
      if (!overlaps(body, solid)) return body
      const falling = body.vy > 0
      return {
        ...body,
        y: falling ? solid.y - body.h : solid.y + solid.h,
        vy: 0,
        grounded: body.grounded || falling,
        ground: falling ? surfaceOf(solid) : body.ground,
      }
    },
    { ...player, y: player.y + player.vy * dt, grounded: false, ground: 'air' },
  )

interface Judged<T> {
  value: T
  faults: readonly string[]
}

const faultOf = (operation: string, failures: readonly { failure_message: string }[]): string =>
  `${operation}: ${failures.map((failure) => failure.failure_message).join(', ')}`

const steerOf = (player: Player, controls: Controls, dt: number): Judged<number> => {
  const result = runOperation(movement, 'steer', {
    direction: Number(controls.right) - Number(controls.left),
    grounded: player.grounded,
    speed: player.vx,
    locked: player.lock > 0,
    dt,
  })
  return result.ok
    ? { value: result.value.speed, faults: [] }
    : { value: player.vx, faults: [faultOf('steer', result.failures)] }
}

const cutOf = (player: Player, held: boolean, flapped: boolean): Judged<number> => {
  const result = runOperation(movement, 'cut_jump', { held, rise_speed: player.vy, flapped })
  return result.ok
    ? { value: result.value.factor, faults: [] }
    : { value: 1, faults: [faultOf('cut_jump', result.failures)] }
}

const launch = (base: Player, result: TakeOff, wall: Wall): Player => {
  switch (result.output) {
    case 'jump': {
      return { ...base, vy: result.value.rise, buffer: 0, coyote: 0, grounded: false }
    }
    case 'wall_kick': {
      return {
        ...base,
        vy: result.value.rise,
        vx: result.value.push,
        facing: wall.side === 1 ? -1 : 1,
        flapped: false,
        buffer: 0,
        lock: result.value.lock,
        cling: 0,
      }
    }
    case 'flap': {
      return { ...base, vy: result.value.rise, buffer: 0, flapped: true }
    }
    case 'no_take_off': {
      return base
    }
  }
}

type TakeOff = Extract<OperationResult<'take_off'>, { ok: true }>

const jumpFrom = (player: Player, controls: Controls, dt: number, wall: Wall): Judged<Player> => {
  const pressed = controls.jump && !player.jumpHeld
  const buffer = pressed ? tuning.jumpBuffer : Math.max(0, player.buffer - dt)
  const coyote = player.grounded ? tuning.coyoteTime : Math.max(0, player.coyote - dt)
  const flapped = player.flapped && !player.grounded
  const cut = cutOf(player, controls.jump, flapped)
  const base = {
    ...player,
    buffer,
    coyote,
    flapped,
    jumpHeld: controls.jump,
    vy: player.vy * cut.value,
  }
  const result = runOperation(movement, 'take_off', {
    grounded: player.grounded,
    buffer,
    coyote,
    pressed,
    flapped,
    wall: wall.side,
    clinging: wall.side !== 0 && player.cling === wall.side,
    fall_speed: player.vy,
  })
  return result.ok
    ? { value: launch(base, result, wall), faults: cut.faults }
    : { value: base, faults: [...cut.faults, faultOf('take_off', result.failures)] }
}

const fallOf = (player: Player, dt: number): Judged<Player> => {
  const result = runOperation(movement, 'fall', { fall_speed: player.vy, dt })
  return result.ok
    ? { value: { ...player, vy: result.value.fall_speed }, faults: [] }
    : { value: player, faults: [faultOf('fall', result.failures)] }
}

const gripOf = (player: Player, controls: Controls, wall: Wall): Judged<Player> => {
  const result = runOperation(movement, 'grip_wall', {
    wall: wall.side,
    pushing: Number(controls.right) - Number(controls.left),
    grounded: player.grounded,
    fall_speed: player.vy,
    clinging: wall.side !== 0 && player.cling === wall.side,
  })
  if (!result.ok) return { value: player, faults: [faultOf('grip_wall', result.failures)] }
  return result.output === 'cling'
    ? { value: { ...player, vy: result.value.slide, cling: wall.side }, faults: [] }
    : { value: { ...player, cling: 0 }, faults: [] }
}

const flapOf = (player: Player): readonly Sound[] => [
  {
    x: player.x + player.w / 2,
    y: player.y + player.h / 2,
    verb: 'flap',
    surface: 'air',
    intensity: 0,
  },
]

const feetOf = (player: Player): Point => ({
  x: player.x + player.w / 2,
  y: player.y + player.h - 2,
})

const landing = (before: Player, after: Player): Judged<readonly Sound[]> => {
  const result = runOperation(movement, 'land', {
    landed: after.grounded && !before.grounded,
    fall_speed: before.vy,
  })
  if (!result.ok) return { value: [], faults: [faultOf('land', result.failures)] }
  if (result.output === 'soft_landing') return { value: [], faults: [] }
  const { intensity } = result.value
  return {
    value: [{ ...feetOf(after), verb: 'landing', surface: after.ground, intensity }],
    faults: [],
  }
}

export const stepPlayer = (
  player: Player,
  controls: Controls,
  platforms: readonly Platform[],
  dt: number,
): PlayerStep => {
  const solids = solidsOf(platforms)
  const wall = wallBeside(player, solids)
  const run = steerOf(player, controls, dt)
  const steered = {
    ...player,
    vx: run.value,
    facing: facingOf(player, run.value),
    lock: Math.max(0, player.lock - dt),
  }
  const jumped = jumpFrom(steered, controls, dt, wall)
  const kicked = jumped.value.lock > steered.lock
  const gravity = fallOf(jumped.value, dt)
  const gripped = kicked
    ? { value: gravity.value, faults: [] }
    : gripOf(gravity.value, controls, wall)
  const falling = gripped.value
  const travelled = moveY(moveX(falling, solids, dt), solids, dt)
  const moved = travelled.grounded ? { ...travelled, cling: 0 as const } : travelled
  const flapped = jumped.value.flapped && !player.flapped
  const landed = landing(falling, moved)
  return {
    player: moved,
    sounds: [
      ...landed.value,
      ...(flapped ? flapOf(jumped.value) : []),
      ...(kicked ? [kickSound(player, wall)] : []),
    ],
    jumped: jumped.value.vy < 0 && player.vy >= 0 && jumped.value.vy === -tuning.jumpSpeed,
    flapped,
    kicked,
    faults: [
      ...run.faults,
      ...jumped.faults,
      ...gravity.faults,
      ...gripped.faults,
      ...landed.faults,
    ],
  }
}
