import { bodySizes } from './hunters'
import type { Controls, PartnerPose, Platform, Player, Point, Sound } from './types'
import { runOperation, type OperationResult } from './contracts/movement/movement.generated'
import { tunings } from './movement.tunings'
import { faultOf, type Judged } from './faults'
import { movement } from './movement'
import { kickSound, moveBody, wallBeside, type Wall } from './walls'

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
  w: bodySizes.wanderer.w,
  h: bodySizes.wanderer.h,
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
  ranUp: false,
  aiming: false,
  aim: { x: 1, y: -0.75 },
  cooldown: 0,
})

const solidsOf = (platforms: readonly Platform[]): readonly Platform[] =>
  platforms.filter((platform) => platform.mat !== 'hazard')

const facingOf = (player: Player, vx: number): 1 | -1 => {
  if (vx > 1) return 1
  return vx < -1 ? -1 : player.facing
}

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
  const result = runOperation(movement, 'cut_jump', {
    held,
    rise_speed: player.vy,
    flapped,
    wall_run: player.ranUp && !player.grounded,
  })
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

const graceOf = (
  player: Player,
  pressed: boolean,
  dt: number,
): Judged<{ buffer: number; coyote: number }> => {
  const result = runOperation(movement, 'count_grace', {
    pressed,
    grounded: player.grounded,
    buffer: player.buffer,
    coyote: player.coyote,
    dt,
  })
  return result.ok
    ? { value: result.value, faults: [] }
    : {
        value: { buffer: player.buffer, coyote: player.coyote },
        faults: [faultOf('count_grace', result.failures)],
      }
}

const jumpFrom = (player: Player, controls: Controls, dt: number, wall: Wall): Judged<Player> => {
  const pressed = controls.jump && !player.jumpHeld
  const grace = graceOf(player, pressed, dt)
  const { buffer, coyote } = grace.value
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
  const faults = [...grace.faults, ...cut.faults]
  return result.ok
    ? { value: launch(base, result, wall), faults }
    : { value: base, faults: [...faults, faultOf('take_off', result.failures)] }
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

const runUpOf = (
  before: Player,
  after: Player,
  controls: Controls,
  solids: readonly Platform[],
): Judged<Player> => {
  const grounded = after.grounded ? { ...after, ranUp: false } : after
  const wall = wallBeside({ ...grounded, grounded: false }, solids)
  const result = runOperation(movement, 'run_up_wall', {
    wall: wall.value.side,
    pushing: Number(controls.right) - Number(controls.left),
    speed: after.vx === 0 ? Math.abs(before.vx) : 0,
    fast: tunings.wallRun.fast,
    used: grounded.ranUp,
    fall_speed: grounded.vy,
  })
  if (!result.ok) {
    return { value: grounded, faults: [...wall.faults, faultOf('run_up_wall', result.failures)] }
  }
  return result.output === 'wall_run'
    ? {
        value: { ...grounded, vy: result.value.rise, grounded: false, ranUp: true },
        faults: wall.faults,
      }
    : { value: grounded, faults: wall.faults }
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
  const walled = wallBeside(player, solids)
  const wall = walled.value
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
  const body = moveBody(falling, solids, dt)
  const ran = runUpOf(falling, body.value, controls, solids)
  const travelled = ran.value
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
    jumped: jumped.value.vy < 0 && player.vy >= 0 && jumped.value.vy === -tunings.jumpRise,
    flapped,
    kicked,
    faults: [
      ...walled.faults,
      ...run.faults,
      ...jumped.faults,
      ...gravity.faults,
      ...gripped.faults,
      ...body.faults,
      ...ran.faults,
      ...landed.faults,
    ],
  }
}

export const bodyOfPose = (pose: PartnerPose): Player => ({
  ...createPlayer(pose),
  vx: pose.vx,
  vy: pose.vy,
  facing: pose.facing,
  grounded: pose.grounded,
  cling: pose.cling,
  aiming: pose.aiming,
  aim: pose.aim,
  charging: pose.charging,
  charge: pose.charge,
})
