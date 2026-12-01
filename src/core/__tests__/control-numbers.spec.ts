import { describe, expect, it } from 'vitest'
import { Arguments } from '../contracts/controls/controls.generated'

const { outputs } = Arguments

describe('the numbers of the controls contract', () => {
  it('waits the same time at the threshold in each rule', () => {
    expect(outputs.leave_threshold.stay.waits_at_the_threshold.seconds).toBe(
      outputs.leave_threshold.leave.leaves_on_a_new_press.seconds,
    )
  })

  it('brings the wanderer back after the same time in each rule', () => {
    expect(outputs.return_from_death.wait.waits_to_come_back.seconds).toBe(
      outputs.return_from_death.respawn.comes_back_after_a_death.seconds,
    )
  })

  it('aims with the same reaches in each rule', () => {
    expect(outputs.pad_aim.no_aim.no_pad_aim).toStrictEqual(outputs.pad_aim.aim.aims_with_the_pad)
  })
})
