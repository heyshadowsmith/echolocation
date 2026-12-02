import { waveSpeed } from './sonar'
import { runOperation, type OperationResult } from './contracts/creatures/creatures.generated'
import { Arguments } from './creatures.numbers'
import { revealAfter, revealTime } from './acts'
import { creatures } from './creatures'
import { faultOf, type Judged } from './faults'
import { centerOf, distance } from './geometry'
import type { Hunter, HunterSpot, Point, Wave } from './types'

export const bodySizes = Arguments.outputs.size_body.body_size.sized_by_body

export const createHunter = (spot: HunterSpot): Hunter => ({
  x: spot.x,
  y: spot.y,
  w: bodySizes.hunter_w,
  h: bodySizes.hunter_h,
  minX: spot.minX,
  maxX: spot.maxX,
  dir: 1,
  mode: 'patrol',
  targetX: spot.x,
  timer: 0,
  revealed: 0,
})

export const alertHunter = (hunter: Hunter, target: Point): Judged<Hunter> => {
  const result = runOperation(creatures, 'alert_hunter', {
    x: hunter.x,
    w: hunter.w,
    min_x: hunter.minX,
    max_x: hunter.maxX,
    target_x: target.x,
  })
  if (!result.ok) return { value: hunter, faults: [faultOf('alert_hunter', result.failures)] }
  return {
    value: {
      ...hunter,
      mode: 'charge',
      targetX: result.value.target_x,
      revealed: revealTime,
    },
    faults: [],
  }
}

type HunterAnswer = Extract<OperationResult<'move_hunter'>, { ok: true }>

const follow = (hunter: Hunter, result: HunterAnswer): Hunter => {
  switch (result.output) {
    case 'patrol_step':
    case 'charge_step': {
      return { ...hunter, x: result.value.x, dir: result.value.dir === 1 ? 1 : -1 }
    }
    case 'arrival': {
      return { ...hunter, x: result.value.x, mode: 'search', timer: result.value.timer }
    }
    case 'search_step': {
      return { ...hunter, timer: result.value.timer }
    }
    case 'calm': {
      return { ...hunter, timer: 0, mode: 'patrol' }
    }
  }
}

const move = (hunter: Hunter, dt: number): Judged<Hunter> => {
  const result = runOperation(creatures, 'move_hunter', {
    mode: hunter.mode,
    x: hunter.x,
    w: hunter.w,
    min_x: hunter.minX,
    max_x: hunter.maxX,
    dir: hunter.dir,
    target_x: hunter.targetX,
    timer: hunter.timer,
    dt,
  })
  return result.ok
    ? { value: follow(hunter, result), faults: [] }
    : { value: hunter, faults: [faultOf('move_hunter', result.failures)] }
}

export const touchedByWave = (
  point: Point,
  waves: readonly Wave[],
  time: number,
  dt: number,
): boolean =>
  waves.some((wave) => {
    const front = (time - wave.born) * waveSpeed
    const gap = distance(wave, point)
    return front <= wave.radius + waveSpeed * dt && gap <= front && gap > front - waveSpeed * dt
  })

export const stepHunter = (
  hunter: Hunter,
  waves: readonly Wave[],
  time: number,
  dt: number,
): Judged<Hunter> => {
  const moved = move(hunter, dt)
  const touched = touchedByWave(centerOf(moved.value), waves, time, dt)
  const shown = revealAfter(touched, moved.value.revealed, dt)
  return {
    value: { ...moved.value, revealed: shown.value },
    faults: [...moved.faults, ...shown.faults],
  }
}
