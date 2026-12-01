import { describe, expect, it } from 'vitest'
import { Arguments } from '../contracts/movement/movement.generated'

const { outputs } = Arguments

describe('the numbers of the movement contract', () => {
  it('gives the kick the same fall speed in each rule that needs it', () => {
    expect(
      new Set([
        outputs.take_off.wall_kick.kicks_from_a_wall.speed,
        outputs.take_off.flap.flaps_once_in_the_air.speed,
        outputs.take_off.no_take_off.starts_nothing.speed,
        outputs.grip_wall.cling.grips_the_wall.speed,
        outputs.grip_wall.let_go.does_not_grip.speed,
      ]),
    ).toStrictEqual(new Set([100]))
  })

  it('gives a loud landing the same speed in each rule', () => {
    expect(
      new Set([
        outputs.land.thud.lands_hard.speed,
        outputs.land.thud.grows_with_the_fall.speed,
        outputs.land.soft_landing.lands_softly.speed,
      ]),
    ).toStrictEqual(new Set([200]))
  })

  it('caps a fall and a landing at the same speed', () => {
    expect(outputs.land.thud.grows_with_the_fall.cap).toBe(
      outputs.fall.falling.falls_with_gravity.cap,
    )
  })
})
