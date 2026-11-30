import { clamp } from './geometry'
import { inkAlpha, inkJitter, inkLife } from './sonar'
import type { Stroke } from './types'

export interface InkLook {
  grow: number
  alpha: number
  flash: number
  glow: number
  width: number
  jitter: number
  dash: readonly number[]
  drip: number
}

const bloomTime = 0.14
const flashTime = 0.3
const fleckAt = 0.42
const dripTime = 2.4

const easeOut = (value: number): number => 1 - (1 - value) ** 3

const dashOf = (life: number): readonly number[] => {
  if (life >= fleckAt) return []
  const dry = 1 - life / fleckAt
  return [Math.max(0.5, 7 * (1 - dry)), 1 + dry * 9]
}

export const dripsFrom = (stroke: Pick<Stroke, 'ny' | 'seed' | 'mat'>): boolean =>
  stroke.ny >= 0 && stroke.mat !== 'hazard' && stroke.seed < 0.4

const dripOf = (stroke: Stroke, age: number, life: number): number => {
  if (!dripsFrom(stroke)) return 0
  const reach = 6 + stroke.seed * 45
  return reach * clamp(age / dripTime, 0, 1) ** 0.7 * Math.min(1, life * 3)
}

export const inkLook = (stroke: Stroke, time: number): InkLook | undefined => {
  const age = time - stroke.born
  const life = inkLife(stroke, time)
  if (age < 0 || life <= 0) return undefined
  const base = stroke.mat === 'moss' ? 2.4 : 1.8
  return {
    grow: easeOut(clamp(age / bloomTime, 0, 1)),
    alpha: inkAlpha(life),
    flash: Math.max(0, 1 - age / flashTime),
    glow: life ** 2,
    width: base * (1 + (1 - life) * 0.9),
    jitter: inkJitter(stroke, life, time),
    dash: dashOf(life),
    drip: dripOf(stroke, age, life),
  }
}

export const imprintLook = (born: number, time: number): InkLook | undefined =>
  inkLook({ x1: 0, y1: 0, x2: 0, y2: 0, mat: 'stone', born, seed: 0.9, nx: 0, ny: -1 }, time)

export interface Ring {
  radius: number
  alpha: number
}

export const waveRings = (front: number, radius: number): readonly Ring[] =>
  [0, 26, 52].flatMap((lag, index) => {
    const at = front - lag
    if (at <= 0 || at > radius) return []
    const fade = (1 - at / radius) ** 1.4
    return [{ radius: at, alpha: fade / (index + 1) }]
  })
