import { describe, expect, it } from 'vitest'
import { stepPebble, throwPebble } from '../pebbles'
import { createPlayer } from '../player'
import { overlaps } from '../geometry'
import { sonarStrokes } from '../sonar'
import type { Chime, Pebble, Platform, Sound } from '../types'

const player = createPlayer({ x: 100, y: 100 })
const floor: Platform = { x: 0, y: 200, w: 1000, h: 50, mat: 'stone' }
const moss: Platform = { ...floor, mat: 'moss' }
const wall: Platform = { x: 150, y: 0, w: 20, h: 300, mat: 'stone' }
const chime: Chime = { x: 140, y: 100, radius: 16, remaining: 0, pulseTimer: 0, revealed: 0 }
const dt = 1 / 60

const pebble = (values: Partial<Pebble>): Pebble => ({
  x: 100,
  y: 100,
  vx: 0,
  vy: 0,
  bounces: 0,
  age: 0,
  seed: false,
  ...values,
})

describe('throwPebble', () => {
  it('throws along the aim at full speed, from the hand', () => {
    const thrown = throwPebble(player, { x: 3, y: -4 }).value
    expect([thrown.x, thrown.y, thrown.vx, thrown.vy]).toStrictEqual([109, 108, 372, -496])
  })

  it('throws straight up', () => {
    const thrown = throwPebble(player, { x: 0, y: -1 }).value
    expect([thrown.vx, thrown.vy]).toStrictEqual([0, -620])
  })

  it('does not fail for an aim with no direction', () => {
    const thrown = throwPebble(player, { x: 0, y: 0 }).value
    expect([thrown.vx, thrown.vy]).toStrictEqual([0, 0])
  })
})

describe('stepPebble', () => {
  it('flies and falls', () => {
    const step = stepPebble(pebble({ vx: 60 }), [], [], dt)
    expect([step.pebble?.x, step.sounds, step.struck]).toStrictEqual([101, [], []])
  })

  it('bounces on stone with a sound that grows with the impact', () => {
    const step = stepPebble(pebble({ y: 195, vy: 700 }), [floor], [], dt)
    expect([
      step.pebble?.bounces,
      step.sounds[0]?.surface,
      step.sounds[0]?.intensity,
    ]).toStrictEqual([1, 'stone', 1])
    expect(step.pebble?.vy).toBeLessThan(0)
  })

  it('bounces on moss', () => {
    const step = stepPebble(pebble({ y: 195, vy: 300 }), [moss], [], dt)
    expect(step.sounds[0]?.surface).toBe('moss')
  })

  it('bounces off a wall', () => {
    const step = stepPebble(pebble({ x: 145, vx: 400 }), [wall], [], dt)
    expect(step.pebble?.vx).toBeCloseTo(-220)
    expect(step.pebble?.bounces).toBe(1)
  })

  it('strikes a chime and stops', () => {
    const step = stepPebble(pebble({ x: 125 }), [], [chime], dt)
    expect([step.pebble, step.struck]).toStrictEqual([undefined, [0]])
  })

  it('stops after its third bounce', () => {
    const step = stepPebble(pebble({ y: 195, vy: 300, bounces: 2 }), [floor], [], dt)
    expect(step.pebble).toBeUndefined()
  })

  it('stops when it is old', () => {
    expect(stepPebble(pebble({ age: 6 }), [], [], dt).pebble).toBeUndefined()
  })
})

describe('bounce sounds', () => {
  const room: readonly Platform[] = [
    { x: 0, y: 500, w: 1000, h: 100, mat: 'stone' },
    { x: 0, y: 0, w: 1000, h: 40, mat: 'stone' },
    { x: 0, y: 0, w: 40, h: 600, mat: 'stone' },
    { x: 960, y: 0, w: 40, h: 600, mat: 'stone' },
  ]
  const angles = Array.from({ length: 36 }, (_, index) => (index / 36) * Math.PI * 2)

  const bounces = (angle: number) =>
    Array.from({ length: 360 }).reduce<{ pebble: Pebble | undefined; sounds: readonly Sound[] }>(
      (state) => {
        const step = state.pebble && stepPebble(state.pebble, room, [], dt)
        return { pebble: step?.pebble, sounds: [...state.sounds, ...(step?.sounds ?? [])] }
      },
      { pebble: throwPebble(player, { x: Math.cos(angle), y: Math.sin(angle) }).value, sounds: [] },
    ).sounds

  const sounds = angles.flatMap((angle) => bounces(angle))

  it('starts each bounce sound outside the surface that it hits', () => {
    const inside = sounds.filter((sound) =>
      room.some((wall) => overlaps({ x: sound.x, y: sound.y, w: 0.01, h: 0.01 }, wall)),
    )
    expect([sounds.length > 36, inside]).toStrictEqual([true, []])
  })

  it('paints the surface that each bounce hits', () => {
    const dark = sounds.filter((sound) => {
      const radius = 90 + 240 * sound.intensity
      return sonarStrokes(room, { ...sound, radius, time: 0, dark: false }).value.every(
        (stroke) =>
          Math.hypot((stroke.x1 + stroke.x2) / 2 - sound.x, (stroke.y1 + stroke.y2) / 2 - sound.y) >
          40,
      )
    })
    expect(dark).toStrictEqual([])
  })
})
