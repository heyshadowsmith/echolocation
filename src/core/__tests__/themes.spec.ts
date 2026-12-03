import { describe, expect, it } from 'vitest'
import { generateLevel } from '../generator'
import { mix } from '../random'

const seeds = Array.from({ length: 24 }, (_, index) => mix(2026, index))

describe('themes', () => {
  const at = (depth: number) => seeds.slice(0, 6).map((seed) => generateLevel(seed, depth))

  it('come in turn with depth', () => {
    expect([1, 2, 3, 4].map((depth) => generateLevel(42, depth).theme)).toStrictEqual([
      'stone',
      'overgrown',
      'crystal',
      'stone',
    ])
  })

  it('give crystal veins only to crystal caverns', () => {
    const veins = (depth: number) =>
      at(depth).every((cavern) => cavern.platforms.some((platform) => platform.mat === 'crystal'))
    expect([
      veins(3),
      at(2).some((cavern) => cavern.platforms.some((p) => p.mat === 'crystal')),
    ]).toStrictEqual([true, false])
  })

  it('cover more floors with moss in an overgrown cavern', () => {
    const moss = (depth: number) =>
      at(depth).reduce(
        (sum, cavern) => sum + cavern.platforms.filter((p) => p.mat === 'moss').length,
        0,
      )
    expect(moss(2) > moss(4)).toBe(true)
  })
})

describe('exits', () => {
  const ends = (depth: number) =>
    new Set(
      seeds.map((seed) => {
        const cavern = generateLevel(seed, depth)
        return cavern.platforms.some(
          (p) =>
            p.x <= cavern.exit.x &&
            p.x + p.w >= cavern.exit.x + cavern.exit.w &&
            p.y === cavern.exit.y + cavern.exit.h,
        )
      }),
    )

  it('stand each exit on a floor', () => {
    expect([ends(1), ends(4)]).toStrictEqual([new Set([true]), new Set([true])])
  })
})
