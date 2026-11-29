import { describe, expect, it } from 'vitest'
import { castRay, centerOf, clamp, distance, noise, overlaps, reflect } from '../geometry'

const box = { x: 10, y: 10, w: 20, h: 20 }

describe('clamp', () => {
  it('keeps a value in range', () => {
    expect([clamp(-1, 0, 1), clamp(0.5, 0, 1), clamp(2, 0, 1)]).toStrictEqual([0, 0.5, 1])
  })
})

describe('distance and boxes', () => {
  it('measures a distance', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  it('finds overlapping boxes', () => {
    expect(overlaps(box, { x: 25, y: 25, w: 10, h: 10 })).toBe(true)
  })

  it('finds boxes that only touch', () => {
    expect(overlaps(box, { x: 30, y: 10, w: 10, h: 10 })).toBe(false)
  })

  it('finds the center of a box', () => {
    expect(centerOf(box)).toStrictEqual({ x: 20, y: 20 })
  })
})

describe('castRay', () => {
  it('hits the left side of a box', () => {
    expect(castRay({ x: 0, y: 20 }, { x: 1, y: 0 }, box, 100)).toStrictEqual({
      x: 10,
      y: 20,
      distance: 10,
      nx: -1,
      ny: 0,
    })
  })

  it('hits the top of a box', () => {
    expect(castRay({ x: 20, y: 0 }, { x: 0, y: 1 }, box, 100)).toStrictEqual({
      x: 20,
      y: 10,
      distance: 10,
      nx: 0,
      ny: -1,
    })
  })

  it('misses a box beside a straight ray', () => {
    expect(castRay({ x: 0, y: 0 }, { x: 0, y: 1 }, box, 100)).toBeUndefined()
  })

  it('misses a box behind the ray', () => {
    expect(castRay({ x: 50, y: 20 }, { x: 1, y: 0 }, box, 100)).toBeUndefined()
  })

  it('ignores a box that holds the origin', () => {
    expect(castRay({ x: 20, y: 20 }, { x: 1, y: 0 }, box, 100)).toBeUndefined()
  })

  it('misses a box out of range', () => {
    expect(castRay({ x: 0, y: 20 }, { x: 1, y: 0 }, box, 5)).toBeUndefined()
  })
})

describe('reflect', () => {
  it('turns a ray back from a wall', () => {
    expect(reflect({ x: 1, y: 0 }, { x: 0, y: 0, distance: 1, nx: -1, ny: 0 })).toStrictEqual({
      x: -1,
      y: 0,
    })
  })
})

describe('noise', () => {
  it('gives a repeatable value from 0 to 1', () => {
    expect([noise(3), noise(3) >= 0, noise(3) < 1]).toStrictEqual([noise(3), true, true])
  })
})
