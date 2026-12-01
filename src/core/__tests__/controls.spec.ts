import { describe, expect, it } from 'vitest'
import { runOperation } from '../contracts/controls/controls.generated'
import { controls } from '../controls'

const keys = { left: false, right: false, up: false, down: false }
const pads = { aim_x: 0, aim_y: 0, move_x: 0, move_y: 0 }

describe('key_aim', () => {
  it('aims the way the arrows point, and not at all when they cancel', () => {
    expect([
      runOperation(controls, 'key_aim', { ...keys, right: true, up: true }),
      runOperation(controls, 'key_aim', { ...keys, left: true, right: true }),
    ]).toMatchObject([
      { output: 'aim', value: { x: 1, y: -1 } },
      { output: 'no_aim', value: { x: 0, y: 0 } },
    ])
  })
})

describe('pad_aim', () => {
  it('aims with the pull first, then the drag, then not at all', () => {
    expect([
      runOperation(controls, 'pad_aim', { ...pads, aim_x: 0.5, move_x: 1 }),
      runOperation(controls, 'pad_aim', { ...pads, move_y: 0.5 }),
      runOperation(controls, 'pad_aim', { ...pads, move_y: 0.3 }),
    ]).toMatchObject([
      { output: 'aim', value: { x: 0.5, y: 0 } },
      { output: 'aim', value: { x: 0, y: 0.5 } },
      { output: 'no_aim', value: { x: 0, y: 0 } },
    ])
  })
})

describe('map_keys', () => {
  it('lets Space jump and only E pulse while F aims', () => {
    const plain = { aiming: false, jump_key: true, space: true, e: false }
    expect([
      runOperation(controls, 'map_keys', plain),
      runOperation(controls, 'map_keys', { ...plain, aiming: true }),
      runOperation(controls, 'map_keys', { ...plain, aiming: true, space: false, e: true }),
    ]).toMatchObject([
      { value: { jump: true, pulse: true } },
      { value: { jump: true, pulse: false } },
      { value: { jump: false, pulse: true } },
    ])
  })
})

describe('leave_threshold', () => {
  it('waits 2.5 seconds and for a new press before it leaves', () => {
    const at = (lingered: number, released: boolean, pressed: boolean) =>
      runOperation(controls, 'leave_threshold', { lingered, released, pressed })
    expect([
      at(1, false, true),
      at(2.5, false, true),
      at(2.5, false, false),
      at(2.5, true, true),
    ]).toMatchObject([
      { output: 'stay', value: { released: false } },
      { output: 'stay', value: { released: false } },
      { output: 'stay', value: { released: true } },
      { output: 'leave', value: { released: true } },
    ])
  })
})

describe('the moments of a life', () => {
  it('steers with the pad, slows a death, and brings the wanderer back after 1.2 seconds', () => {
    expect([
      runOperation(controls, 'steer_pad', { left_key: false, right_key: false, drag: -0.5 }),
      runOperation(controls, 'pace_time', { status: 'dead', status_time: 0.1 }),
      runOperation(controls, 'return_from_death', { status: 'dead', status_time: 1.3 }),
      runOperation(controls, 'return_from_death', { status: 'dead', status_time: 1 }),
    ]).toMatchObject([
      { value: { left: true, right: false } },
      { value: { pace: 0.3 } },
      { output: 'respawn' },
      { output: 'wait' },
    ])
  })
})
