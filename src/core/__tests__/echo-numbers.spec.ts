import { describe, expect, it } from 'vitest'
import { Arguments } from '../echoes.numbers'
const { outputs } = Arguments

describe('the numbers of the echoes contract', () => {
  it('spreads a wave and the last ink at the same speed', () => {
    expect(
      new Set([
        outputs.fade_wave.spreading.spreads_at_its_pace.speed,
        outputs.fade_wave.faded.spreads_at_its_pace.speed,
        outputs.sweep_cave.sweep.sweeps_the_whole_cave.speed,
      ]),
    ).toStrictEqual(new Set([720]))
  })
})
