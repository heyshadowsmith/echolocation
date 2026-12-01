import { revealTime } from '../acts'
import { describe, expect, it } from 'vitest'
import { chargeShare, exitShare, runShare, shownShare, waveFront } from '../display'
import { Arguments } from '../contract/movement/movement.generated'

const moves = {
  jumpSpeed: Arguments.outputs.take_off.jump.jump_is_full.rise,
  flapSpeed: Arguments.outputs.take_off.flap.flap_is_a_small_hop.rise,
  runSpeed: Arguments.outputs.steer.run.accelerates_toward_the_target.speed,
  gravity: Arguments.outputs.fall.falling.falls_with_gravity.accel,
}
import { tuning } from '../tuning'

describe('display shares', () => {
  it('turns times and speeds into parts of their full value', () => {
    expect([
      shownShare(revealTime),
      chargeShare(99),
      exitShare(0),
      runShare(-moves.runSpeed),
      waveFront(0.5),
    ]).toStrictEqual([1, 1, 0, 1, tuning.waveSpeed / 2])
  })
})
