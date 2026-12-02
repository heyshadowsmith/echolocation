import { waveSpeed } from '../sonar'
import { revealTime } from '../acts'
import { describe, expect, it } from 'vitest'
import { chargeShare, exitShare, runShare, shownShare, waveFront } from '../display'
import { tunings } from '../movement.tunings'
const moves = {
  jumpSpeed: tunings.jumpRise,
  flapSpeed: tunings.flapRise,
  runSpeed: tunings.run.speed,
  gravity: tunings.gravity,
}

describe('display shares', () => {
  it('turns times and speeds into parts of their full value', () => {
    expect([
      shownShare(revealTime),
      chargeShare(99),
      exitShare(0),
      runShare(-moves.runSpeed),
      waveFront(0.5),
    ]).toStrictEqual([1, 1, 0, 1, waveSpeed / 2])
  })
})
