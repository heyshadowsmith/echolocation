import { actions } from './actions'
import { promises } from './actions.promises'
import { runOperation } from './contracts/actions/actions.generated'
import { tunings } from './actions.tunings'
import { faultOf, type Judged } from './faults'
import type { Point } from './types'

export const { revealTime } = tunings

export const fullVoice = promises.tapTime + tunings.yellGrowth

const kept = <T>(value: T): Judged<T> => ({ value, faults: [] })

export const dropPebble = (vy: number, dt: number): Judged<number> => {
  const result = runOperation(actions, 'drop_pebble', { vy, dt })
  return result.ok
    ? kept(result.value.vy)
    : { value: vy, faults: [faultOf('drop_pebble', result.failures)] }
}

export const revealAfter = (touched: boolean, revealed: number, dt: number): Judged<number> => {
  const result = runOperation(actions, 'reveal', { touched, revealed, dt })
  return result.ok
    ? kept(result.value.revealed)
    : { value: revealed, faults: [faultOf('reveal', result.failures)] }
}

export const coolArm = (thrown: boolean, cooldown: number, dt: number): Judged<number> => {
  const result = runOperation(actions, 'cool_arm', { thrown, cooldown, dt })
  return result.ok
    ? kept(result.value.cooldown)
    : { value: cooldown, faults: [faultOf('cool_arm', result.failures)] }
}

export const faceAim = (aim: Point, facing: 1 | -1): Judged<1 | -1> => {
  const result = runOperation(actions, 'face_aim', { aim_x: aim.x, facing })
  if (!result.ok) return { value: facing, faults: [faultOf('face_aim', result.failures)] }
  return kept(result.value.facing === 1 ? 1 : -1)
}

export const throwAlong = (aim: Point): Judged<Point> => {
  const result = runOperation(actions, 'throw_pebble', { aim_x: aim.x, aim_y: aim.y })
  return result.ok
    ? kept({ x: result.value.vx, y: result.value.vy })
    : { value: { x: 0, y: 0 }, faults: [faultOf('throw_pebble', result.failures)] }
}

export interface Bounce {
  speed: number
  across: number
  intensity: number
}

export const bounceOff = (axis: 'x' | 'y', speed: number, across: number): Judged<Bounce> => {
  const result = runOperation(actions, 'bounce_pebble', { axis, speed, across })
  return result.ok
    ? kept(result.value)
    : {
        value: { speed, across, intensity: 0 },
        faults: [faultOf('bounce_pebble', result.failures)],
      }
}

export const retires = (flight: {
  bounces: number
  age: number
  struck: boolean
}): Judged<boolean> => {
  const result = runOperation(actions, 'retire_pebble', flight)
  return result.ok
    ? kept(result.output === 'spent')
    : { value: true, faults: [faultOf('retire_pebble', result.failures)] }
}

export const throwsSeed = (holding: boolean): Judged<boolean> => {
  const result = runOperation(actions, 'choose_throw', { holding })
  return result.ok
    ? kept(result.output === 'seed')
    : { value: false, faults: [faultOf('choose_throw', result.failures)] }
}

export const bursts = (flight: { bounces: number; stopped: boolean }): Judged<boolean> => {
  const result = runOperation(actions, 'burst_seed', flight)
  return result.ok
    ? kept(result.output === 'bursts')
    : { value: true, faults: [faultOf('burst_seed', result.failures)] }
}

export interface Ringing {
  remaining: number
  pulse_timer: number
  pulses: boolean
}

export const ringChime = (remaining: number, pulseTimer: number, dt: number): Judged<Ringing> => {
  const result = runOperation(actions, 'ring_chime', { remaining, pulse_timer: pulseTimer, dt })
  return result.ok
    ? kept(result.value)
    : {
        value: { remaining, pulse_timer: pulseTimer, pulses: false },
        faults: [faultOf('ring_chime', result.failures)],
      }
}

export type Voice =
  | { kind: 'charge'; charge: number }
  | { kind: 'quiet' }
  | { kind: 'tap' }
  | { kind: 'yell'; intensity: number }

export const voiceOf = (
  press: { pulsing: boolean; charging: boolean; charge: number },
  dt: number,
): Judged<Voice> => {
  const result = runOperation(actions, 'voice', { ...press, dt })
  if (!result.ok) return { value: { kind: 'quiet' }, faults: [faultOf('voice', result.failures)] }
  switch (result.output) {
    case 'charging_voice': {
      return kept({ kind: 'charge', charge: result.value.charge })
    }
    case 'quiet': {
      return kept({ kind: 'quiet' })
    }
    case 'tap': {
      return kept({ kind: 'tap' })
    }
    case 'yell': {
      return kept({ kind: 'yell', intensity: result.value.intensity })
    }
  }
}
