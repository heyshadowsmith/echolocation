import { describe, expect, it } from 'vitest'
import { Arguments } from '../contracts/actions/actions.generated'

const { outputs } = Arguments

describe('the numbers of the actions contract', () => {
  it('ends a tap and starts a clap at the same time', () => {
    expect(outputs.voice.tap.taps_on_a_short_press.seconds).toBe(
      outputs.voice.clap.claps_on_a_long_press.seconds,
    )
  })

  it('ends the flight of a pebble at the same bounces and time in each rule', () => {
    expect(outputs.retire_pebble.flying.flies_on).toStrictEqual(outputs.retire_pebble.spent.stops)
  })
})
