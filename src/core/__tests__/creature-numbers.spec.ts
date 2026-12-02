import { describe, expect, it } from 'vitest'
import { Arguments } from '../creatures.numbers'
const { outputs, definitions } = Arguments

describe('the numbers of the creatures contract', () => {
  it('hatches young of the size and pace of a hatchling', () => {
    const young = outputs.hit_creature.hatched.bursts_into_two
    expect([young.hatchling_radius, young.hatchling_pace]).toStrictEqual([
      definitions.eye_roll.sized_by_kind.hatchling_radius,
      outputs.roll_eye.rolled.rolls_at_its_speed.hatchling_pace,
    ])
  })
})
