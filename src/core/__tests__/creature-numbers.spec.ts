import { describe, expect, it } from 'vitest'
import { Arguments } from '../contracts/creatures/creatures.generated'

const { outputs, definitions } = Arguments

describe('the numbers of the creatures contract', () => {
  it('gives a charging hunter the same pace in each rule', () => {
    expect(
      new Set([
        outputs.move_hunter.charge_step.charges_far.pace,
        outputs.move_hunter.charge_step.sprints_toward_the_sound.pace,
        outputs.move_hunter.arrival.arrives.pace,
      ]),
    ).toStrictEqual(new Set([270]))
  })

  it('gives a rushing spider the same pace in each rule', () => {
    expect(
      new Set([
        outputs.move_spider.rush_step.rushes_far.pace,
        outputs.move_spider.rush_step.rushes_toward_the_sound.pace,
        outputs.move_spider.lurk.reaches_the_height.pace,
      ]),
    ).toStrictEqual(new Set([260]))
  })

  it('hatches young of the size and pace of a hatchling', () => {
    const young = outputs.hit_creature.hatched.bursts_into_two
    expect([young.hatchling_radius, young.hatchling_pace]).toStrictEqual([
      definitions.eye_roll.sized_by_kind.hatchling_radius,
      outputs.roll_eye.rolled.rolls_at_its_speed.hatchling_pace,
    ])
  })
})
