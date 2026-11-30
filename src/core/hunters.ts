import { centerOf, clamp, distance } from './geometry'
import { hunterSize, tuning } from './tuning'
import type { Hunter, HunterSpot, Point, Wave } from './types'

export const createHunter = (spot: HunterSpot): Hunter => ({
  x: spot.x,
  y: spot.y,
  w: hunterSize.w,
  h: hunterSize.h,
  minX: spot.minX,
  maxX: spot.maxX,
  dir: 1,
  mode: 'patrol',
  targetX: spot.x,
  timer: 0,
  revealed: 0,
  echoed: false,
})

export const alertHunter = (hunter: Hunter, target: Point): Hunter => ({
  ...hunter,
  mode: 'charge',
  targetX: clamp(target.x - hunter.w / 2, hunter.minX, hunter.maxX - hunter.w),
  revealed: tuning.hunterRevealTime,
})

const patrol = (hunter: Hunter, dt: number): Hunter => {
  const x = hunter.x + hunter.dir * tuning.hunterPatrolSpeed * dt
  if (x <= hunter.minX) return { ...hunter, x: hunter.minX, dir: 1 }
  if (x + hunter.w >= hunter.maxX) return { ...hunter, x: hunter.maxX - hunter.w, dir: -1 }
  return { ...hunter, x }
}

const charge = (hunter: Hunter, dt: number): Hunter => {
  const gap = hunter.targetX - hunter.x
  const stride = tuning.hunterChargeSpeed * dt
  if (Math.abs(gap) <= stride) {
    return { ...hunter, x: hunter.targetX, mode: 'search', timer: tuning.hunterSearchTime }
  }
  return { ...hunter, x: hunter.x + Math.sign(gap) * stride, dir: gap > 0 ? 1 : -1 }
}

const search = (hunter: Hunter, dt: number): Hunter => {
  const timer = hunter.timer - dt
  return timer > 0 ? { ...hunter, timer } : { ...hunter, timer: 0, mode: 'patrol' }
}

const move = (hunter: Hunter, dt: number): Hunter => {
  switch (hunter.mode) {
    case 'patrol': {
      return patrol(hunter, dt)
    }
    case 'charge': {
      return charge(hunter, dt)
    }
    case 'search': {
      return search(hunter, dt)
    }
  }
}

export const touchedByWave = (
  point: Point,
  waves: readonly Wave[],
  time: number,
  dt: number,
): boolean =>
  waves.some((wave) => {
    const front = (time - wave.born) * tuning.waveSpeed
    const gap = distance(wave, point)
    return (
      front <= wave.radius + tuning.waveSpeed * dt &&
      gap <= front &&
      gap > front - tuning.waveSpeed * dt
    )
  })

export const stepHunter = (
  hunter: Hunter,
  waves: readonly Wave[],
  time: number,
  dt: number,
): Hunter => {
  const moved = move(hunter, dt)
  const touched = touchedByWave(centerOf(moved), waves, time, dt)
  const revealed = touched ? tuning.hunterRevealTime : Math.max(0, moved.revealed - dt)
  return { ...moved, revealed, echoed: touched }
}
