import { describe, expect, it } from 'vitest'
import { fresh } from '@/core/__tests__/fixtures'
import { generateLevel } from '@/core/generator'
import type { GameEvent, Sound } from '@/core/types'
import { createAnim, ownEvents, partnerEvents, stepAnim } from '@/game/animator'

const game = fresh(generateLevel(7, 1), 0)
const landing = (heard: boolean, from = 1): GameEvent => {
  const source: Sound = { x: 0, y: 0, verb: 'landing', surface: 'stone', intensity: 1, heard, from }
  return { kind: 'sound', verb: 'landing', x: 0, y: 0, radius: 330, notes: [], source }
}
const standing = { ...game.player, grounded: true }
const flying = { ...game.player, grounded: false }

describe('the animation of each wanderer', () => {
  it('gives a sound of a partner only to that partner', () => {
    const events = [landing(false), landing(true), landing(true, 2)]
    expect([ownEvents(events), partnerEvents(events, 1), partnerEvents(events, 2)]).toStrictEqual([
      [landing(false)],
      [landing(true)],
      [landing(true, 2)],
    ])
  })

  it('lands the own wanderer when it makes a landing sound on the ground', () => {
    const anim = createAnim()
    stepAnim(anim, { ...game, time: 1, player: standing, events: [landing(false)] }, 0.01)
    expect(anim.landed).toStrictEqual({ at: 1, value: 1 })
  })

  it('lands the partner when its pose comes down just after its landing sound', () => {
    const anim = createAnim()
    stepAnim(anim, { ...game, time: 1, player: flying, events: [landing(true)] }, 0.01)
    const before = anim.landed.at
    stepAnim(anim, { ...game, time: 1.05, player: standing, events: [] }, 0.05)
    expect([before, anim.landed]).toStrictEqual([-99, { at: 1, value: 1 }])
  })

  it('does not land the partner when its pose stays in the air', () => {
    const anim = createAnim()
    stepAnim(anim, { ...game, time: 1, player: flying, events: [landing(true)] }, 0.01)
    stepAnim(anim, { ...game, time: 1.5, player: standing, events: [] }, 0.5)
    expect(anim.landed.at).toBe(-99)
  })

  it('keeps the mark of a struck wall only while the wall is struck', () => {
    const platform = { x: 40, y: 0, w: 10, h: 90, mat: 'stone' } as const
    const hit = { kind: 'struck', x: 40, y: 0, w: 10, h: 90 } as const
    const wall = { platform, state: 'struck', timer: 0, hit: true } as const
    const anim = createAnim()
    stepAnim(anim, { ...game, walls: [wall], events: [hit] }, 1 / 60)
    const kept = anim.struck.length
    stepAnim(anim, { ...game, walls: [{ ...wall, state: 'open' }], events: [] }, 1 / 60)
    expect([kept, anim.struck.length]).toStrictEqual([1, 0])
  })
})
