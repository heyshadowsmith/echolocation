import { describe, expect, it } from 'vitest'
import { Arguments as acoustics } from '../contracts/acoustics/acoustics.generated'
import { Arguments as echoes } from '../contracts/echoes/echoes.generated'

describe('the numbers that two contracts share', () => {
  it('lights the ridges over the range of the radius of a clap', () => {
    const clap = acoustics.outputs.emit_sound.ripple.clap_scales_with_the_charge
    const ridges = echoes.outputs.light_ridges.lit.lights_the_ridges
    expect([ridges.quietest, ridges.span]).toStrictEqual([clap.base, clap.growth])
  })
})
