import { clamp, overlaps } from './geometry'
import { playerSize, tuning } from './tuning'
import type { Controls, Platform, Player, Point, Sound, SoundSurface } from './types'
import { canKick, kickOff, kickSound, slideDown, wallBeside, type Wall } from './walls'

export interface PlayerStep {
  player: Player
  sounds: readonly Sound[]
  jumped: boolean
  flapped: boolean
  kicked: boolean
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

const approach = (value: number, target: number, amount: number): number =>
  value < target ? Math.min(target, value + amount) : Math.max(target, value - amount)

const runVelocity = (player: Player, controls: Controls, dt: number): number => {
  const direction = Number(controls.right) - Number(controls.left)
  const accel = player.grounded ? tuning.groundAccel : tuning.airAccel
  return approach(player.vx, direction * tuning.runSpeed, accel * dt)
}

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

const jumpFrom = (player: Player, controls: Controls, dt: number, wall: Wall): Player => {
  const pressed = controls.jump && !player.jumpHeld
  const buffer = pressed ? tuning.jumpBuffer : Math.max(0, player.buffer - dt)
  const coyote = player.grounded ? tuning.coyoteTime : Math.max(0, player.coyote - dt)
  const flapped = player.flapped && !player.grounded
  const cut = !controls.jump && player.vy < 0 && !flapped ? tuning.jumpCut : 1
  const base = { ...player, buffer, coyote, flapped, jumpHeld: controls.jump, vy: player.vy * cut }
  if (buffer > 0 && coyote > 0) {
    return { ...base, vy: -tuning.jumpSpeed, buffer: 0, coyote: 0, grounded: false }
  }
  if (pressed && canKick(player, wall)) return kickOff(base, wall)
  return pressed && !flapped && !player.grounded
    ? { ...base, vy: -tuning.flapSpeed, buffer: 0, flapped: true }
    : base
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

const landing = (before: Player, after: Player): readonly Sound[] => {
  const landed = after.grounded && !before.grounded && before.vy > tuning.landingMinSpeed
  if (!landed) return []
  const intensity = clamp(
    (before.vy - tuning.landingMinSpeed) / (tuning.maxFall - tuning.landingMinSpeed),
    0,
    1,
  )
  return [{ ...feetOf(after), verb: 'landing', surface: after.ground, intensity }]
}

export const stepPlayer = (
  player: Player,
  controls: Controls,
  platforms: readonly Platform[],
  dt: number,
): PlayerStep => {
  const solids = solidsOf(platforms)
  const wall = wallBeside(player, solids)
  const vx = player.lock > 0 ? player.vx : runVelocity(player, controls, dt)
  const steered = {
    ...player,
    vx,
    facing: facingOf(player, vx),
    lock: Math.max(0, player.lock - dt),
  }
  const jumped = jumpFrom(steered, controls, dt, wall)
  const kicked = jumped.lock > steered.lock
  const gravity = { ...jumped, vy: Math.min(tuning.maxFall, jumped.vy + tuning.gravity * dt) }
  const falling = kicked ? gravity : slideDown(gravity, controls, wall)
  const travelled = moveY(moveX(falling, solids, dt), solids, dt)
  const moved = travelled.grounded ? { ...travelled, cling: 0 as const } : travelled
  const flapped = jumped.flapped && !player.flapped
  return {
    player: moved,
    sounds: [
      ...landing(falling, moved),
      ...(flapped ? flapOf(jumped) : []),
      ...(kicked ? [kickSound(player, wall)] : []),
    ],
    jumped: jumped.vy < 0 && player.vy >= 0 && jumped.vy === -tuning.jumpSpeed,
    flapped,
    kicked,
  }
}
