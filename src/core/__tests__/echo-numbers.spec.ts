import { describe, expect, it } from 'vitest'
import { Arguments } from '../contracts/echoes/echoes.generated'

const { outputs } = Arguments

describe('the numbers of the echoes contract', () => {
  it('spreads a wave and the last ink at the same speed', () => {
    expect(
      new Set([
        outputs.fade_wave.spreading.still_spreads.speed,
        outputs.fade_wave.faded.has_faded.speed,
        outputs.sweep_cave.sweep.sweeps_the_whole_cave.speed,
      ]),
    ).toStrictEqual(new Set([720]))
  })

  it('ends a wave at the same margin in each rule', () => {
    expect(outputs.fade_wave.faded.has_faded.margin).toBe(
      outputs.fade_wave.spreading.still_spreads.margin,
    )
  })

  it('lights the ridges from the same radius in each rule', () => {
    expect(outputs.light_ridges.unlit.leaves_the_ridges_dark.loud).toBe(
      outputs.light_ridges.lit.lights_the_ridges.loud,
    )
  })
})
