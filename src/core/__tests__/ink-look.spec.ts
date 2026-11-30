import { describe, expect, it } from 'vitest'
import { dripsFrom, imprintLook, inkLook, waveRings } from '../ink-look'
import type { Stroke } from '../types'

const stroke: Stroke = {
  x1: 0,
  y1: 0,
  x2: 10,
  y2: 0,
  mat: 'stone',
  born: 1,
  seed: 0.2,
  nx: 0,
  ny: 1,
}

describe('inkLook', () => {
  it('shows nothing before the wave arrives', () => {
    expect(inkLook(stroke, 0.5)).toBeUndefined()
  })

  it('shows nothing after the ink dries', () => {
    expect(inkLook(stroke, 6)).toBeUndefined()
  })

  it('blooms from the point of impact with a hot flash', () => {
    const look = inkLook(stroke, 1.05)
    expect([(look?.grow ?? 1) < 1, (look?.flash ?? 0) > 0.5]).toStrictEqual([true, true])
  })

  it('is fully drawn, glowing and solid while it is wet', () => {
    const look = inkLook(stroke, 1.5)
    expect([look?.grow, look?.flash, look?.dash]).toStrictEqual([1, 0, []])
    expect(look?.glow).toBeGreaterThan(0.7)
  })

  it('spreads wider as it dries', () => {
    expect(inkLook(stroke, 4)?.width).toBeGreaterThan(inkLook(stroke, 1.5)?.width ?? 0)
  })

  it('draws moss with a softer, wider line', () => {
    expect(inkLook({ ...stroke, mat: 'moss' }, 1.5)?.width).toBeGreaterThan(
      inkLook(stroke, 1.5)?.width ?? 0,
    )
  })

  it('breaks into flecks before it evaporates', () => {
    expect(inkLook(stroke, 4.2)?.dash).toHaveLength(2)
  })

  it('lets a drip grow down from a ceiling', () => {
    expect((inkLook(stroke, 3)?.drip ?? 0) > (inkLook(stroke, 1.5)?.drip ?? 0)).toBe(true)
  })

  it('makes no drip on a floor', () => {
    expect(inkLook({ ...stroke, ny: -1 }, 3)?.drip).toBe(0)
  })
})

describe('dripsFrom', () => {
  it('drips from walls and ceilings, for some strokes only', () => {
    expect([
      dripsFrom({ ny: 0, seed: 0.1, mat: 'stone' }),
      dripsFrom({ ny: 1, seed: 0.9, mat: 'stone' }),
      dripsFrom({ ny: 1, seed: 0.1, mat: 'hazard' }),
    ]).toStrictEqual([true, false, false])
  })
})

describe('waveRings', () => {
  it('trails two ripples behind the front, each fainter', () => {
    const rings = waveRings(200, 400)
    expect(rings.map((ring) => ring.radius)).toStrictEqual([200, 174, 148])
    const alphas = rings.map((ring) => ring.alpha)
    expect(alphas).toStrictEqual([...alphas].sort((a, b) => b - a))
  })

  it('shows only the rings that have left the origin', () => {
    expect(waveRings(30, 400).map((ring) => ring.radius)).toStrictEqual([30, 4])
  })

  it('shows nothing past the radius', () => {
    expect(waveRings(500, 400)).toStrictEqual([])
  })
})

describe('imprintLook', () => {
  it('flashes, then dries like ink without drips', () => {
    expect([imprintLook(1, 1.05)?.flash, imprintLook(1, 3)?.drip, imprintLook(1, 6)]).toStrictEqual(
      [expect.any(Number), 0, undefined],
    )
  })
})
