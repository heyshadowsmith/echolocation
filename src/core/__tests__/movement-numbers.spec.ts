import { describe, expect, it } from 'vitest'
import { Arguments } from '../movement.numbers'
const { outputs } = Arguments

describe('the numbers of the movement contract', () => {
  it('caps a fall and a landing at the same speed', () => {
    expect(outputs.land.thud.grows_with_the_fall.cap).toBe(
      outputs.fall.falling.falls_with_gravity.cap,
    )
  })
})
