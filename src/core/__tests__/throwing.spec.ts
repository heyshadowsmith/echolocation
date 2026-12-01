import { describe, expect, it } from 'vitest'
import { createPlayer } from '../player'
import { defaultAim, pebblePath, steeringOf, stepAim } from '../throwing'
import type { Platform } from '../types'
import { idle } from './fixtures'

const player = { ...createPlayer({ x: 100, y: 470 }), grounded: true }
const floor: Platform = { x: 0, y: 500, w: 1000, h: 100, mat: 'stone' }

describe('defaultAim', () => {
  it('aims up and forward', () => {
    expect([defaultAim(player), defaultAim({ ...player, facing: -1 })]).toStrictEqual([
      { x: 1, y: -0.75 },
      { x: -1, y: -0.75 },
    ])
  })
})

describe('steeringOf', () => {
  it('keeps the controls of a player who does not aim', () => {
    const controls = { ...idle, right: true, jump: true }
    expect(steeringOf(player, controls)).toBe(controls)
  })

  it('stops the steps of a player who aims, but keeps the jump', () => {
    const controls = steeringOf({ ...player, aiming: true }, { ...idle, right: true, jump: true })
    expect([controls.right, controls.jump]).toStrictEqual([false, true])
  })
})

describe('stepAim', () => {
  it('starts to aim in the default direction', () => {
    const step = stepAim(player, { ...idle, pebble: true })
    expect([step.player.aiming, step.player.aim, step.thrown]).toStrictEqual([
      true,
      { x: 1, y: -0.75 },
      undefined,
    ])
  })

  it('starts to aim along the stick, and turns to face it', () => {
    const step = stepAim(player, { ...idle, pebble: true, aim: { x: -1, y: 0 } })
    expect([step.player.aim, step.player.facing]).toStrictEqual([{ x: -1, y: 0 }, -1])
  })

  it('keeps the last aim when the stick lets go', () => {
    const aiming = { ...player, aiming: true, aim: { x: 0, y: -1 } }
    expect(stepAim(aiming, { ...idle, pebble: true }).player.aim).toStrictEqual({ x: 0, y: -1 })
  })

  it('keeps its facing for an aim straight up', () => {
    const aiming = { ...player, aiming: true, facing: -1 as const }
    expect(stepAim(aiming, { ...idle, pebble: true, aim: { x: 0, y: -1 } }).player.facing).toBe(-1)
  })

  it('does not aim while the arm rests', () => {
    const step = stepAim({ ...player, cooldown: 0.2 }, { ...idle, pebble: true })
    expect(step.player.aiming).toBe(false)
  })

  it('throws along the aim on release', () => {
    const step = stepAim({ ...player, aiming: true, aim: { x: 0, y: -1 } }, idle)
    expect([step.player.aiming, step.thrown?.vx, step.thrown?.vy]).toStrictEqual([false, 0, -620])
  })

  it('does nothing without the button', () => {
    expect(stepAim(player, idle)).toStrictEqual({ player, thrown: undefined, faults: [] })
  })
})

describe('pebblePath', () => {
  it('traces the flight of the pebble up to its first bounce', () => {
    const path = pebblePath({ ...player, aim: { x: 1, y: -0.75 } }, [floor], [])
    const last = path.at(-1)
    expect(path.length).toBeGreaterThan(5)
    expect([Math.round(last?.y ?? 0) >= 490, (last?.x ?? 0) > 109]).toStrictEqual([true, true])
  })

  it('traces a flight that does not land in time', () => {
    expect(pebblePath({ ...player, aim: { x: 1, y: -1 } }, [], [])).toHaveLength(25)
  })

  it('stops the trace at a chime that the pebble strikes', () => {
    const chime = { x: 160, y: 478, radius: 16, remaining: 0, pulseTimer: 0, revealed: 0 }
    const path = pebblePath({ ...player, aim: { x: 1, y: 0 } }, [], [chime])
    expect((path.at(-1)?.x ?? 0) < 160).toBe(true)
  })
})
