import { castRay, distance, noise, reflect, type RayHit } from './geometry'
import { inkOf } from './ink'
import { tuning } from './tuning'
import type { InkMaterial, Platform, Point, Stroke } from './types'

interface SurfaceHit extends RayHit {
  platform: number
  mat: InkMaterial
  travelled: number
}

export interface Emission extends Point {
  radius: number
  time: number
}

const nearestHit = (
  platforms: readonly Platform[],
  origin: Point,
  direction: Point,
  range: number,
): SurfaceHit | undefined =>
  platforms.reduce<SurfaceHit | undefined>((best, platform, index) => {
    const hit = castRay(origin, direction, platform, range)
    return hit === undefined || (best !== undefined && best.distance <= hit.distance)
      ? best
      : { ...hit, platform: index, mat: platform.mat, travelled: hit.distance }
  }, undefined)

export const rayCount = (radius: number): number =>
  Math.round(Math.min(240, Math.max(48, radius * 0.4)))

export const traceRay = (
  platforms: readonly Platform[],
  origin: Point,
  direction: Point,
  radius: number,
): readonly (SurfaceHit | undefined)[] => {
  const first = nearestHit(platforms, origin, direction, radius)
  if (first === undefined || !inkOf(first.mat).reflects) return [first, undefined]
  const bounced = reflect(direction, first)
  const start = { x: first.x + first.nx * 0.5, y: first.y + first.ny * 0.5 }
  const second = nearestHit(platforms, start, bounced, radius - first.distance)
  return [
    first,
    second === undefined ? undefined : { ...second, travelled: first.distance + second.distance },
  ]
}

const edgeKey = (hit: SurfaceHit): string => `${hit.platform}:${hit.nx}:${hit.ny}`

const strokeFrom = (a: SurfaceHit, b: SurfaceHit, time: number): Stroke => ({
  x1: a.x,
  y1: a.y,
  x2: b.x,
  y2: b.y,
  mat: a.mat,
  born: time + Math.min(a.travelled, b.travelled) / tuning.waveSpeed,
  seed: noise(a.x * 0.37 + a.y * 1.91),
  nx: a.nx,
  ny: a.ny,
})

const dotStroke = (hit: SurfaceHit, time: number): Stroke =>
  strokeFrom(
    { ...hit, x: hit.x - hit.ny * 4, y: hit.y - hit.nx * 4 },
    { ...hit, x: hit.x + hit.ny * 4, y: hit.y + hit.nx * 4 },
    time,
  )

const joins = (a: SurfaceHit | undefined, b: SurfaceHit | undefined): b is SurfaceHit =>
  a !== undefined &&
  b !== undefined &&
  edgeKey(a) === edgeKey(b) &&
  distance(a, b) <= tuning.strokeGap

const strokesOfLayer = (
  hits: readonly (SurfaceHit | undefined)[],
  time: number,
): readonly Stroke[] =>
  hits.flatMap((hit, index) => {
    if (hit === undefined) return []
    const next = hits[(index + 1) % hits.length]
    if (joins(hit, next)) return [strokeFrom(hit, next, time)]
    return joins(hits[(index + hits.length - 1) % hits.length], hit) ? [] : [dotStroke(hit, time)]
  })

export const sonarStrokes = (
  platforms: readonly Platform[],
  emission: Emission,
): readonly Stroke[] => {
  const count = rayCount(emission.radius)
  const traces = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2
    return traceRay(
      platforms,
      emission,
      { x: Math.cos(angle), y: Math.sin(angle) },
      emission.radius,
    )
  })
  return [0, 1].flatMap((layer) =>
    strokesOfLayer(
      traces.map((trace) => trace[layer]),
      emission.time,
    ),
  )
}

export const inkLife = (stroke: Pick<Stroke, 'born'>, time: number): number =>
  time < stroke.born ? 0 : Math.max(0, 1 - (time - stroke.born) / tuning.inkLife)

export const inkAlpha = (life: number): number => life ** 1.6

export const inkJitter = (stroke: Stroke, life: number, time: number): number => {
  const bleed = (1 - life) * 3.2 * Math.sin(stroke.seed * 40 + time * 3)
  const buzz = stroke.mat === 'hazard' ? life * 2.4 * Math.sin(time * 60 + stroke.seed * 90) : 0
  return bleed + buzz
}
