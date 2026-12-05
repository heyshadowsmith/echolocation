import { describe, expect, it } from 'vitest'
import { buildCavern, type Cavern } from '../generator'
import { band } from '../maze-parts'
import { mix } from '../random'
import type { Level } from '../types'
import { climbOut, finishes } from './bot'

const seeds = Array.from({ length: 24 }, (_, index) => mix(2026, index))
const depths = [1, 2, 3, 4, 6, 8]
const withoutHunters = (cavern: Level): Level => ({ ...cavern, enemies: [], eyes: [], spiders: [] })
const walks = (cavern: Cavern): boolean => finishes(withoutHunters(cavern.level), cavern.waypoints)

describe('the way through each maze', () => {
  it.each(depths)(
    'can be finished at depth %i by a player who jumps at edges and drops down each shaft',
    (depth) => {
      const stuck = seeds.filter((seed) => !walks(buildCavern(seed, depth)))
      expect(stuck).toStrictEqual([])
    },
    180_000,
  )

  it('lets a wanderer climb back up each shaft of the way, rung by rung', () => {
    const shafts = seeds.slice(0, 3).flatMap((seed) => {
      const cavern = buildCavern(seed, 6)
      return cavern.waypoints.slice(0, -1).map((shaft) => ({ level: cavern.level, shaft }))
    })
    const fallen = shafts.filter(({ level, shaft }) => {
      const climbed = climbOut(level, shaft)
      return climbed.player.y + climbed.player.h > shaft.y + 1
    })
    expect([shafts.length, fallen.length]).toStrictEqual([9, 0])
  }, 60_000)

  it('drops the way one band at a time, and ends at the exit', () => {
    const cavern = buildCavern(seeds[0] as number, 6)
    const exit = cavern.level.exit
    expect(cavern.waypoints.map((point) => Math.floor((point.y - 1) / band))).toStrictEqual([
      0,
      1,
      2,
      Math.floor((exit.y + exit.h - 1) / band),
    ])
  })
})
