import { castRay, distance, noise, reflect, type RayHit } from './geometry'
import { runOperation } from './contracts/echoes/echoes.generated'
import { tunings } from './echoes.tunings'
import { echoes } from './echoes'
import { faultOf, type Judged } from './faults'
import { inkOf, paintOf } from './ink'
import type { InkMaterial, Platform, Point, Stroke } from './types'

const rays = tunings.ink
export const { waveSpeed } = tunings

interface SurfaceHit extends RayHit {
  platform: number
  mat: InkMaterial
  travelled: number
}

export interface Emission extends Point {
  radius: number
  time: number
  dark: boolean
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
      : { ...hit, platform: index, mat: paintOf(platform), travelled: hit.distance }
  }, undefined)

interface InkPlan {
  rays: number
  lasts: number
  lasting: number
}

type InkLife = Omit<InkPlan, 'rays'>

const planInk = (radius: number, dark = false): Judged<InkPlan> => {
  const result = runOperation(echoes, 'plan_ink', { radius, dark })
  return result.ok
    ? { value: result.value, faults: [] }
    : {
        value: { rays: rays.fewest, lasts: rays.lasts, lasting: rays.lasts },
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

const strokeFrom = (a: SurfaceHit, b: SurfaceHit, time: number, life: InkLife): Stroke => ({
  x1: a.x,
  y1: a.y,
  x2: b.x,
  y2: b.y,
  mat: a.mat,
  born: time + Math.min(a.travelled, b.travelled) / waveSpeed,
  lasts: inkOf(a.mat).lasting ? life.lasting : life.lasts,
  seed: noise(a.x * 0.37 + a.y * 1.91),
  nx: a.nx,
  ny: a.ny,
})

const dotStroke = (hit: SurfaceHit, time: number, life: InkLife): Stroke =>
  strokeFrom(
    { ...hit, x: hit.x - hit.ny * 4, y: hit.y - hit.nx * 4 },
    { ...hit, x: hit.x + hit.ny * 4, y: hit.y + hit.nx * 4 },
    time,
    life,
  )

const pairs = (hits: readonly (SurfaceHit | undefined)[]) =>
  hits.map((hit, index) => {
    const next = hits[(index + 1) % hits.length]
    return hit !== undefined && next !== undefined && edgeKey(hit) === edgeKey(next)
      ? { hit, next, gap: distance(hit, next) }
      : undefined
  })

export const joinGaps = (gaps: readonly number[]): Judged<readonly boolean[]> => {
  const result = runOperation(echoes, 'join_hits', { gaps })
  return result.ok
    ? { value: result.value.joined, faults: [] }
    : { value: gaps.map((gap) => gap > Infinity), faults: [faultOf('join_hits', result.failures)] }
}

const joinsOf = (
  hits: readonly (SurfaceHit | undefined)[],
): Judged<readonly (SurfaceHit | undefined)[]> => {
  const candidates = pairs(hits)
  const gaps = candidates.flatMap((pair) => (pair === undefined ? [] : [pair.gap]))
  const joins = joinGaps(gaps)
  const joined = joins.value
  const next = candidates.reduce<{ at: number; list: readonly (SurfaceHit | undefined)[] }>(
    (state, pair) =>
      pair === undefined
        ? { ...state, list: [...state.list, undefined] }
        : {
            at: state.at + 1,
            list: [...state.list, joined[state.at] === true ? pair.next : undefined],
          },
    { at: 0, list: [] },
  ).list
  return { value: next, faults: joins.faults }
}

const strokesOfLayer = (
  hits: readonly (SurfaceHit | undefined)[],
  time: number,
  life: InkLife,
): Judged<readonly Stroke[]> => {
  const joined = joinsOf(hits)
  const strokes = hits.flatMap((hit, index) => {
    if (hit === undefined) return []
    const next = joined.value[index]
    if (next !== undefined) return [strokeFrom(hit, next, time, life)]
    return joined.value[(index + hits.length - 1) % hits.length] === undefined
      ? [dotStroke(hit, time, life)]
      : []
  })
  return { value: strokes, faults: joined.faults }
}

export const sonarStrokes = (
  platforms: readonly Platform[],
  emission: Emission,
): Judged<readonly Stroke[]> => {
  const plan = planInk(emission.radius, emission.dark)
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
  const layers = [0, 1].map((layer) =>
    strokesOfLayer(
      traces.map((trace) => trace[layer]),
      emission.time,
      plan.value,
    ),
  )
  return {
    value: layers.flatMap((layer) => layer.value),
    faults: [...plan.faults, ...layers.flatMap((layer) => layer.faults)],
  }
}

export const inkLife = (stroke: Pick<Stroke, 'born' | 'lasts'>, time: number): number =>
  time < stroke.born ? 0 : Math.max(0, 1 - (time - stroke.born) / stroke.lasts)

export const inkAlpha = (life: number): number => life ** 1.6

export const inkJitter = (stroke: Stroke, life: number, time: number): number => {
  const bleed = (1 - life) * 3.2 * Math.sin(stroke.seed * 40 + time * 3)
  const buzz = stroke.mat === 'hazard' ? life * 2.4 * Math.sin(time * 60 + stroke.seed * 90) : 0
  return bleed + buzz
}

export const keptStrokes = (count: number): Judged<number> => {
  const result = runOperation(echoes, 'keep_strokes', { count })
  return result.ok
    ? { value: result.value.count, faults: [] }
    : { value: count, faults: [faultOf('keep_strokes', result.failures)] }
}
