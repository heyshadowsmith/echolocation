import { describe, expect, it } from 'vitest'
import { inkAlpha, inkJitter, inkLife, rayCount, sonarStrokes, traceRay } from '../sonar'
import type { Platform, Stroke } from '../types'

const stone: Platform = { x: 100, y: -50, w: 20, h: 100, mat: 'stone' }
const moss: Platform = { ...stone, mat: 'moss' }
const backWall: Platform = { x: -120, y: -50, w: 20, h: 100, mat: 'stone' }
const origin = { x: 0, y: 0 }
const east = { x: 1, y: 0 }

describe('rayCount', () => {
  it('casts more rays for a wider sound, in a range', () => {
    expect([rayCount(10), rayCount(300), rayCount(5000)]).toStrictEqual([48, 120, 240])
  })
})

describe('traceRay', () => {
  it('finds nothing in open space', () => {
    expect(traceRay([], origin, east, 300)).toStrictEqual([undefined, undefined])
  })

  it('stops at moss', () => {
    const [first, second] = traceRay([moss], origin, east, 300)
    expect([first?.mat, second]).toStrictEqual(['moss', undefined])
  })

  it('bounces off stone to a second surface', () => {
    const [first, second] = traceRay([stone, backWall], origin, east, 300)
    expect([first?.travelled, second?.travelled, second?.platform]).toStrictEqual([100, 299.5, 1])
  })

  it('bounces off stone into open space', () => {
    expect(traceRay([stone], origin, east, 300)[1]).toBeUndefined()
  })

  it('keeps the nearest of two surfaces', () => {
    const far: Platform = { ...stone, x: 200 }
    expect(traceRay([far, stone], origin, east, 300)[0]?.platform).toBe(1)
  })
})

describe('sonarStrokes', () => {
  const room: readonly Platform[] = [
    { x: -200, y: -200, w: 400, h: 20, mat: 'stone' },
    { x: -200, y: 180, w: 400, h: 20, mat: 'hazard' },
    { x: -200, y: -200, w: 20, h: 400, mat: 'moss' },
    { x: 180, y: -200, w: 20, h: 400, mat: 'stone' },
  ]

  it('draws ink on each surface in range, after the sound reaches it', () => {
    const strokes = sonarStrokes(room, { x: 0, y: 0, radius: 400, time: 2, dark: false }).value
    expect(new Set(strokes.map((stroke) => stroke.mat))).toStrictEqual(
      new Set(['stone', 'hazard', 'moss']),
    )
    expect(strokes.every((stroke) => stroke.born > 2)).toBe(true)
  })

  it('draws a short dot where one ray touches a small surface', () => {
    const post: Platform = { x: 300, y: -1, w: 4, h: 2, mat: 'stone' }
    const strokes = sonarStrokes([post], { x: 0, y: 0, radius: 400, time: 0, dark: false }).value
    expect(
      strokes.map((stroke) => Math.hypot(stroke.x2 - stroke.x1, stroke.y2 - stroke.y1)),
    ).toStrictEqual([8])
  })

  it('draws nothing out of range', () => {
    expect(
      sonarStrokes(room, { x: 0, y: 0, radius: 50, time: 0, dark: false }).value,
    ).toStrictEqual([])
  })
})

describe('ink decay', () => {
  const stroke: Stroke = {
    x1: 0,
    y1: 0,
    x2: 1,
    y2: 0,
    mat: 'stone',
    born: 1,
    lasts: 4,
    seed: 0.5,
    nx: 0,
    ny: -1,
  }

  it('is invisible before the sound arrives', () => {
    expect(inkLife(stroke, 0.5)).toBe(0)
  })

  it('fades over four seconds', () => {
    expect([inkLife(stroke, 1), inkLife(stroke, 3), inkLife(stroke, 9)]).toStrictEqual([1, 0.5, 0])
  })

  it('tapers the opacity on a power curve', () => {
    expect([inkAlpha(1), inkAlpha(0)]).toStrictEqual([1, 0])
  })

  it('does not bleed while the ink is fresh', () => {
    expect(inkJitter(stroke, 1, 2)).toBeCloseTo(0)
  })

  it('bleeds as the ink dries', () => {
    expect(Math.abs(inkJitter(stroke, 0, 2))).toBeGreaterThan(0)
  })

  it('makes a fresh hazard vibrate', () => {
    expect(Math.abs(inkJitter({ ...stroke, mat: 'hazard' }, 1, 2))).toBeGreaterThan(0)
  })
})
