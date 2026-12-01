import { castRay, distance, noise, reflect, type RayHit } from './geometry'
import { Arguments, runOperation } from './contract/echoes/echoes.generated'
import { echoes } from './echoes'
import { faultOf, type Judged } from './faults'
import { inkOf } from './ink'
import { tuning } from './tuning'
import type { InkMaterial, Platform, Point, Stroke } from './types'

const rays = Arguments.outputs.plan_ink.ink_plan.casts_rays_for_its_size
export const waveSpeed = Arguments.outputs.fade_wave.spreading.still_spreads.speed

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

interface InkPlan {
  rays: number
  lasts: number
}

const planInk = (radius: number): Judged<InkPlan> => {
  const result = runOperation(echoes, 'plan_ink', { radius })
  return result.ok
    ? { value: result.value, faults: [] }
    : {
        value: { rays: rays.fewest, lasts: rays.lasts },
        faults: [faultOf('plan_ink', result.failures)],
      }
}

export const rayCount = (radius: number): number => planInk(radius).value.rays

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

const strokeFrom = (a: SurfaceHit, b: SurfaceHit, time: number, lasts: number): Stroke => ({
  x1: a.x,
  y1: a.y,
  x2: b.x,
  y2: b.y,
  mat: a.mat,
  born: time + Math.min(a.travelled, b.travelled) / waveSpeed,
  lasts,
  seed: noise(a.x * 0.37 + a.y * 1.91),
  nx: a.nx,
  ny: a.ny,
})

const dotStroke = (hit: SurfaceHit, time: number, lasts: number): Stroke =>
  strokeFrom(
    { ...hit, x: hit.x - hit.ny * 4, y: hit.y - hit.nx * 4 },
    { ...hit, x: hit.x + hit.ny * 4, y: hit.y + hit.nx * 4 },
    time,
    lasts,
  )

const joins = (a: SurfaceHit | undefined, b: SurfaceHit | undefined): b is SurfaceHit =>
  a !== undefined &&
  b !== undefined &&
  edgeKey(a) === edgeKey(b) &&
  distance(a, b) <= tuning.strokeGap

const strokesOfLayer = (
  hits: readonly (SurfaceHit | undefined)[],
  time: number,
  lasts: number,
): readonly Stroke[] =>
  hits.flatMap((hit, index) => {
    if (hit === undefined) return []
    const next = hits[(index + 1) % hits.length]
    if (joins(hit, next)) return [strokeFrom(hit, next, time, lasts)]
    return joins(hits[(index + hits.length - 1) % hits.length], hit)
      ? []
      : [dotStroke(hit, time, lasts)]
  })

export const sonarStrokes = (
  platforms: readonly Platform[],
  emission: Emission,
): Judged<readonly Stroke[]> => {
  const plan = planInk(emission.radius)
  const count = plan.value.rays
  const traces = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2
    return traceRay(
      platforms,
      emission,
      { x: Math.cos(angle), y: Math.sin(angle) },
      emission.radius,
    )
  })
  const strokes = [0, 1].flatMap((layer) =>
    strokesOfLayer(
      traces.map((trace) => trace[layer]),
      emission.time,
      plan.value.lasts,
    ),
  )
  return { value: strokes, faults: plan.faults }
}

export const inkLife = (stroke: Pick<Stroke, 'born' | 'lasts'>, time: number): number =>
  time < stroke.born ? 0 : Math.max(0, 1 - (time - stroke.born) / stroke.lasts)

export const inkAlpha = (life: number): number => life ** 1.6

export const inkJitter = (stroke: Stroke, life: number, time: number): number => {
  const bleed = (1 - life) * 3.2 * Math.sin(stroke.seed * 40 + time * 3)
  const buzz = stroke.mat === 'hazard' ? life * 2.4 * Math.sin(time * 60 + stroke.seed * 90) : 0
  return bleed + buzz
}
