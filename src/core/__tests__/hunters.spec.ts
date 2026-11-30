import { describe, expect, it } from 'vitest'
import { alertHunter, createHunter, stepHunter, touchedByWave } from '../hunters'
import type { Hunter, Wave } from '../types'

const spot = { x: 100, y: 0, minX: 50, maxX: 300 }
const dt = 1 / 60

const steps = (hunter: Hunter, frames: number, waves: readonly Wave[] = []): Hunter =>
  Array.from({ length: frames }).reduce<Hunter>(
    (current, _, index) => stepHunter(current, waves, index * dt, dt),
    hunter,
  )

describe('createHunter', () => {
  it('starts on patrol', () => {
    const hunter = createHunter(spot)
    expect([hunter.mode, hunter.x, hunter.dir, hunter.revealed]).toStrictEqual([
      'patrol',
      100,
      1,
      0,
    ])
  })
})

describe('patrol', () => {
  it('walks to the end of its ledge and turns back', () => {
    const hunter = steps(createHunter(spot), 60 * 4)
    expect([hunter.dir, hunter.x < 266]).toStrictEqual([-1, true])
  })

  it('turns at the start of its ledge', () => {
    const hunter = steps({ ...createHunter(spot), dir: -1 }, 60)
    expect([hunter.dir, hunter.x > 50]).toStrictEqual([1, true])
  })
})

describe('alert', () => {
  it('charges the origin of the sound, inside its ledge', () => {
    const hunter = alertHunter(createHunter(spot), { x: 1000, y: 0 })
    expect([hunter.mode, hunter.targetX]).toStrictEqual(['charge', 266])
  })

  it('sprints to the target, then searches', () => {
    const hunter = steps(alertHunter(createHunter(spot), { x: 67, y: 0 }), 30)
    expect([hunter.mode, hunter.x, hunter.dir]).toStrictEqual(['search', 50, -1])
  })

  it('moves toward a target on its right', () => {
    const hunter = steps(alertHunter(createHunter(spot), { x: 317, y: 0 }), 10)
    expect([hunter.mode, hunter.dir]).toStrictEqual(['charge', 1])
  })

  it('goes back on patrol after a search', () => {
    const hunter = steps(alertHunter(createHunter(spot), { x: 117, y: 0 }), 200)
    expect(hunter.mode).toBe('patrol')
  })
})

describe('touchedByWave', () => {
  const wave: Wave = { x: 0, y: 0, radius: 300, born: 0, verb: 'tap' }

  it('is true when the front of the wave passes the point', () => {
    expect(touchedByWave({ x: 100, y: 0 }, [wave], 100 / 720, dt)).toBe(true)
  })

  it('is false before the front arrives', () => {
    expect(touchedByWave({ x: 200, y: 0 }, [wave], 100 / 720, dt)).toBe(false)
  })

  it('is false after the front passes', () => {
    expect(touchedByWave({ x: 10, y: 0 }, [wave], 100 / 720, dt)).toBe(false)
  })

  it('is false out of the radius', () => {
    expect(touchedByWave({ x: 400, y: 0 }, [wave], 400 / 720, dt)).toBe(false)
  })
})

describe('echo', () => {
  it('marks the hunter that a wave front touches in this step', () => {
    const wave: Wave = { x: 117, y: 20, radius: 300, born: 0, verb: 'tap' }
    const touched = stepHunter(createHunter(spot), [wave], 0.01, dt)
    expect([touched.echoed, stepHunter(touched, [], 1, dt).echoed]).toStrictEqual([true, false])
  })
})

describe('reveal', () => {
  it('shows a hunter that a wave touches, then hides it', () => {
    const wave: Wave = { x: 117, y: 20, radius: 300, born: 0, verb: 'tap' }
    const touched = stepHunter(createHunter(spot), [wave], 0.01, dt)
    const later = stepHunter(touched, [], 1, 1)
    expect([touched.revealed, later.revealed]).toStrictEqual([1.3, 0.30000000000000004])
  })
})
