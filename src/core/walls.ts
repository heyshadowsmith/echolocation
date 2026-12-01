import { runOperation } from './contracts/movement/movement.generated'
import { faultOf, type Judged } from './faults'
import { overlaps } from './geometry'
import { movement } from './movement'
import type { Platform, Player, Sound, SoundSurface } from './types'

export interface Wall {
  side: -1 | 0 | 1
  surface: SoundSurface
}

const none: Wall = { side: 0, surface: 'air' }

const reach = 2

export const surfaceOf = (platform: Platform): 'stone' | 'moss' =>
  platform.mat === 'moss' ? 'moss' : 'stone'

const touching = (
  player: Player,
  solids: readonly Platform[],
  side: -1 | 1,
): 'none' | 'stone' | 'moss' => {
  const probe = {
    x: side === 1 ? player.x + player.w : player.x - reach,
    y: player.y + 4,
    w: reach,
    h: player.h - 8,
  }
  const solid = solids.find((platform) => overlaps(probe, platform))
  return solid === undefined ? 'none' : surfaceOf(solid)
}

export const wallBeside = (player: Player, solids: readonly Platform[]): Judged<Wall> => {
  const result = runOperation(movement, 'find_wall', {
    grounded: player.grounded,
    right: touching(player, solids, 1),
    left: touching(player, solids, -1),
  })
  if (!result.ok) return { value: none, faults: [faultOf('find_wall', result.failures)] }
  if (result.output === 'no_wall') return { value: none, faults: [] }
  return {
    value: { side: result.value.side === 1 ? 1 : -1, surface: result.value.surface },
    faults: [],
  }
}

export const kickSound = (player: Player, wall: Wall): Sound => ({
  x: wall.side === 1 ? player.x + player.w : player.x,
  y: player.y + player.h / 2,
  verb: 'landing',
  surface: wall.surface,
  intensity: 0,
})

interface Axis {
  axis: 'x' | 'y'
  at: 'x' | 'y'
  size: 'w' | 'h'
  speed: 'vx' | 'vy'
}

const across: Axis = { axis: 'x', at: 'x', size: 'w', speed: 'vx' }
const down: Axis = { axis: 'y', at: 'y', size: 'h', speed: 'vy' }

const collide = (body: Judged<Player>, solid: Platform, axis: Axis): Judged<Player> => {
  const player = body.value
  if (!overlaps(player, solid)) return body
  const result = runOperation(movement, 'collide', {
    axis: axis.axis,
    position: player[axis.at],
    size: player[axis.size],
    speed: player[axis.speed],
    solid_start: solid[axis.at],
    solid_size: solid[axis.size],
  })
  if (!result.ok) return { ...body, faults: [...body.faults, faultOf('collide', result.failures)] }
  const { position, speed, landed } = result.value
  const stopped = { ...player, [axis.at]: position, [axis.speed]: speed }
  return {
    value: landed ? { ...stopped, grounded: true, ground: surfaceOf(solid) } : stopped,
    faults: body.faults,
  }
}

const travel = (player: Player, solids: readonly Platform[], axis: Axis): Judged<Player> =>
  solids.reduce<Judged<Player>>((body, solid) => collide(body, solid, axis), {
    value: player,
    faults: [],
  })

export const moveBody = (
  player: Player,
  solids: readonly Platform[],
  dt: number,
): Judged<Player> => {
  const sideways = travel({ ...player, x: player.x + player.vx * dt }, solids, across)
  const fallen = travel(
    { ...sideways.value, y: player.y + player.vy * dt, grounded: false, ground: 'air' },
    solids,
    down,
  )
  return { value: fallen.value, faults: [...sideways.faults, ...fallen.faults] }
}
