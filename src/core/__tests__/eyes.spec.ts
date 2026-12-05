import { describe, expect, it } from 'vitest'
import { createEye, eyeBox, groundUnder, hatch, stepEye } from '../eyes'
import { createGame, stepGame } from '../game'
import type { Eye, Game, Level } from '../types'
import { idle, quietRoom } from './fixtures'

const dt = 1 / 60
const level: Level = { ...quietRoom, eyes: [{ x: 200, y: 488, minX: 40, maxX: 620 }] }
const game = { ...createGame(level, 0), waves: [] }
const eye = createEye({ x: 200, y: 488, minX: 40, maxX: 620 })

const roll = (start: Eye, frames: number, state: Game = game): readonly [Eye, number] =>
  Array.from({ length: frames }).reduce<readonly [Eye, number]>(
    ([current, sounds]) => {
      const step = stepEye(current, state, dt)
      return [step.eye, sounds + step.sounds.length]
    },
    [start, 0],
  )

describe('createEye', () => {
  it('starts still and unseen, ready to clatter', () => {
    expect([eye.radius, eye.dir, eye.spin, eye.clatter, eye.revealed]).toStrictEqual([
      12, 1, 0, 0, 0,
    ])
  })
})

describe('stepEye', () => {
  it('rolls along its floor and spins as it goes', () => {
    const [rolled] = roll(eye, 60)
    expect(rolled.x).toBeCloseTo(295)
    expect(rolled.spin).toBeCloseTo(95 / 12)
  })

  it('turns back at the end of its floor', () => {
    const [rolled] = roll({ ...eye, x: 600 }, 30)
    expect([rolled.dir, rolled.x < 608]).toStrictEqual([-1, true])
  })

  it('turns back at the start of its floor', () => {
    const [rolled] = roll({ ...eye, x: 60, dir: -1 }, 30)
    expect([rolled.dir, rolled.x > 52]).toStrictEqual([1, true])
  })

  it('clatters about twice a second', () => {
    expect(roll(eye, 60)[1]).toBe(3)
  })

  it('clatters on the surface under it', () => {
    const onStone = stepEye(eye, game, dt).sounds[0]
    const onMoss = stepEye({ ...eye, x: 500 }, game, dt).sounds[0]
    expect([onStone?.verb, onStone?.surface, onMoss?.surface]).toStrictEqual([
      'roll',
      'stone',
      'moss',
    ])
  })

  it('shows when a wave touches it, then fades', () => {
    const wave = { x: 201, y: 488, radius: 150, born: 0, verb: 'roll' as const }
    const touched = stepEye(eye, { ...game, waves: [wave], time: 0.005 }, dt).eye
    const later = stepEye(touched, game, 0.25).eye
    expect([touched.revealed, later.revealed]).toStrictEqual([1.3, 1.05])
  })
})

describe('groundUnder', () => {
  it('counts the air under an eye as stone', () => {
    expect(groundUnder({ ...eye, y: 100 }, quietRoom.platforms)).toBe('stone')
  })
})

describe('eyeBox', () => {
  it('fits inside the ball', () => {
    expect(eyeBox(eye)).toStrictEqual({
      x: 190.4,
      y: 478.4,
      w: 19.200000000000003,
      h: 19.200000000000003,
    })
  })
})

describe('a nesting eye', () => {
  const nest = createEye({ x: 300, y: 483, minX: 40, maxX: 620, nest: true })

  it('is larger and rolls slower than an eye', () => {
    const [rolled] = roll(nest, 60)
    const [plain] = roll(eye, 60)
    expect([nest.radius, rolled.x - nest.x < plain.x - eye.x]).toStrictEqual([17, true])
  })

  it('hatches two small, fast eyes that roll apart on the same floor', () => {
    const young = hatch(nest)
    expect(
      young.map((item) => [item.radius, item.speed, item.dir, item.y + item.radius]),
    ).toStrictEqual([
      [7, 1.7, -1, 500],
      [7, 1.7, 1, 500],
    ])
  })

  it('bursts into two eyes when a pebble hits it, with a loud cry', () => {
    const nested = createGame(
      { ...quietRoom, eyes: [{ x: 300, y: 483, minX: 40, maxX: 620, nest: true }] },
      0,
    )
    const pebble = { x: 300, y: 483, vx: 0, vy: 0, bounces: 0, age: 0, seed: false }
    const after = stepGame({ ...nested, pebbles: [pebble] }, idle, dt)
    const cries = after.events.filter((event) => event.kind === 'sound' && event.verb === 'cry')
    expect([
      after.eyes.length,
      after.eyes.every((item) => item.nest === undefined),
      cries.length,
    ]).toStrictEqual([2, true, 1])
  })

  it('lets a pebble kill a small eye for good', () => {
    const young = hatch(nest)
    const nested = { ...createGame(quietRoom, 0), eyes: young }
    const target = young[0] ?? nest
    const pebble = { x: target.x, y: target.y, vx: 0, vy: 0, bounces: 0, age: 0, seed: false }
    expect(stepGame({ ...nested, pebbles: [pebble] }, idle, dt).eyes).toHaveLength(1)
  })
})
