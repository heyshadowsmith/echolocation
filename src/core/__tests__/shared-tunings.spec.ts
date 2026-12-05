import { describe, expect, it } from 'vitest'
import { tunings as acoustics } from '../acoustics.tunings'
import { tunings as echoes } from '../echoes.tunings'

describe('the tunings that two domains share', () => {
  it('lights the ridges over the range of the radius of a yell', () => {
    const { yell } = acoustics.radius
    expect([echoes.ridges.quietest, echoes.ridges.span]).toStrictEqual([yell.base, yell.growth])
  })
})
