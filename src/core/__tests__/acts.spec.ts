import { describe, expect, it } from 'vitest'
import {
  bounceOff,
  coolArm,
  faceAim,
  retires,
  revealAfter,
  ringChime,
  throwAlong,
  voiceOf,
} from '../acts'

const operation = (faults: readonly string[]) => faults.map((fault) => fault.split(':', 1)[0])

describe('the actions contract', () => {
  it('reports a voice that breaks the contract, and stays quiet', () => {
    const voice = voiceOf({ pulsing: false, charging: true, charge: -1 }, 0.1)
    expect([voice.value, operation(voice.faults)]).toStrictEqual([{ kind: 'quiet' }, ['voice']])
  })

  it('reports a throw that breaks the contract, and throws nothing', () => {
    const thrown = throwAlong({ x: 'up' as unknown as number, y: 0 })
    expect([thrown.value, operation(thrown.faults)]).toStrictEqual([
      { x: 0, y: 0 },
      ['throw_pebble'],
    ])
  })

  it('reports a facing that breaks the contract, and keeps the facing', () => {
    const faced = faceAim({ x: 1, y: 0 }, 0 as unknown as 1)
    expect(operation(faced.faults)).toStrictEqual(['face_aim'])
  })

  it('reports a bounce that breaks the contract, and keeps the speed', () => {
    const bounce = bounceOff('z' as unknown as 'x', 300, 10)
    expect([bounce.value, operation(bounce.faults)]).toStrictEqual([
      { speed: 300, across: 10, intensity: 0 },
      ['bounce_pebble'],
    ])
  })

  it('reports a flight that breaks the contract, and stops the pebble', () => {
    const spent = retires({ bounces: -1, age: 0, struck: false })
    expect([spent.value, operation(spent.faults)]).toStrictEqual([true, ['retire_pebble']])
  })

  it('reports a chime that breaks the contract, and keeps it silent', () => {
    const ringing = ringChime(-1, 0, 0.1)
    expect([ringing.value.pulses, operation(ringing.faults)]).toStrictEqual([false, ['ring_chime']])
  })

  it('reports a rest or a reveal that breaks the contract, and keeps the time', () => {
    const rest = coolArm(false, 0.3, 0)
    const shown = revealAfter(false, 0.5, 0)
    expect([rest.value, shown.value, operation([...rest.faults, ...shown.faults])]).toStrictEqual([
      0.3,
      0.5,
      ['cool_arm', 'reveal'],
    ])
  })
})
