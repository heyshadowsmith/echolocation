import { describe, expect, it } from 'vitest'
import { resolveContacts } from '../contacts'
import { createEye, stepEye } from '../eyes'
import { createGame } from '../game'
import { alertHunter, createHunter, stepHunter } from '../hunters'
import { strikeCreatures } from '../slaying'
import { alertSpider, createSpider, stepSpider } from '../spiders'
import type { EyeKind, Game } from '../types'
import { eventKinds, quietRoom } from './fixtures'

const hunter = createHunter({ x: 100, y: 0, minX: 50, maxX: 300 })
const spider = createSpider({ x: 730, y: 300, side: -1, minY: 200, maxY: 480 })
const eye = createEye({ x: 200, y: 488, minX: 40, maxX: 620 })
const game = { ...createGame(quietRoom, 0), events: [] }

const operation = (faults: readonly string[]) => faults.map((fault) => fault.split(':', 1)[0])

describe('the creatures contract', () => {
  it('reports a hunter that breaks the contract, and keeps it as it was', () => {
    const alerted = alertHunter({ ...hunter, w: NaN }, { x: 200, y: 0 })
    const moved = stepHunter(hunter, [], 0, 0)
    expect([operation(alerted.faults), operation(moved.faults), moved.value.x]).toStrictEqual([
      ['alert_hunter'],
      ['move_hunter', 'reveal'],
      100,
    ])
  })

  it('reports a spider that breaks the contract, and keeps it as it was', () => {
    const alerted = alertSpider({ ...spider, minY: NaN }, { x: 0, y: 300 })
    const moved = stepSpider(spider, [], 0, 0)
    expect([operation(alerted.faults), operation(moved.faults), moved.value.y]).toStrictEqual([
      ['alert_spider'],
      ['move_spider', 'reveal'],
      300,
    ])
  })

  it('reports an eye that breaks the contract, and keeps it still', () => {
    const step = stepEye(eye, game, 0)
    expect([operation(step.faults), step.eye.x, step.sounds]).toStrictEqual([['roll_eye'], 200, []])
  })

  it('reports a touch that breaks the contract', () => {
    const odd: Game = {
      ...game,
      eyes: [{ ...eye, kind: 'giant' as EyeKind }],
      player: { ...game.player, x: 190, y: 470 },
    }
    expect(eventKinds(resolveContacts(odd))).toContain('violation')
  })

  it('reports a hit that breaks the contract, and keeps the pebble', () => {
    const odd: Game = {
      ...game,
      eyes: [{ ...eye, kind: 'giant' as EyeKind }],
      pebbles: [{ x: 200, y: 488, vx: 0, vy: 0, bounces: 0, age: 0, seed: false }],
    }
    const after = strikeCreatures(odd).game
    expect([eventKinds(after), after.eyes.length, after.pebbles.length]).toStrictEqual([
      ['violation'],
      1,
      1,
    ])
  })
})
