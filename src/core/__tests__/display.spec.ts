import { describe, expect, it } from 'vitest'
import { chargeShare, exitShare, runShare, shownShare, waveFront } from '../display'
import { tuning } from '../tuning'

describe('display shares', () => {
  it('turns times and speeds into parts of their full value', () => {
    expect([
      shownShare(tuning.hunterRevealTime),
      chargeShare(99),
      exitShare(0),
      runShare(-tuning.runSpeed),
      waveFront(0.5),
    ]).toStrictEqual([1, 1, 0, 1, tuning.waveSpeed / 2])
  })
})
