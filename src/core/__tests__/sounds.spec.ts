import { describe, expect, it } from 'vitest'
import { emitSound, strikeChime } from '../sounds'
import type { Game, Sound, SoundVerb } from '../types'
import { eventKinds, quietRoom, room, settled } from './fixtures'

const game = settled(room)
const quiet = settled(quietRoom)

const sound = (values: Partial<Sound>): Sound => ({
  x: 200,
  y: 480,
  verb: 'tap',
  surface: 'air',
  intensity: 0,
  ...values,
})

const afterEvents = (state: Game): Game => ({ ...state, events: [], pending: [], waves: [] })

describe('emitSound', () => {
  it('sends a ripple that maps the room', () => {
    const next = emitSound(afterEvents(quiet), sound({}))
    expect([next.waves.length, next.events[0]?.kind]).toStrictEqual([1, 'sound'])
    expect(next.strokes.length).toBeGreaterThan(quiet.strokes.length)
  })

  it('is silent when moss absorbs it', () => {
    const next = emitSound(afterEvents(quiet), sound({ verb: 'footstep', surface: 'moss' }))
    expect([next.waves, eventKinds(next)]).toStrictEqual([[], ['silenced']])
  })

  it('reports a sound that breaks the contract', () => {
    const next = emitSound(afterEvents(quiet), sound({ verb: 'yell', intensity: 2 }))
    expect(eventKinds(next)).toStrictEqual(['violation'])
  })

  it('alerts a hunter in reach when the wave arrives', () => {
    const next = emitSound(afterEvents(game), sound({ x: 700, verb: 'yell', intensity: 0.5 }))
    expect(next.pending.map((item) => item.kind)).toStrictEqual(['alert'])
    expect(next.pending[0]?.at).toBeGreaterThan(game.time)
  })

  it('does not alert a hunter out of reach', () => {
    const next = emitSound(afterEvents(game), sound({ x: 100 }))
    expect(next.pending).toStrictEqual([])
  })

  it('reports a hearing that breaks the contract', () => {
    const lost = { ...afterEvents(game), player: { ...game.player, x: NaN } }
    expect(eventKinds(emitSound(lost, sound({})))).toStrictEqual(['sound', 'violation'])
  })

  it('lets hunters and chimes ignore the roll of an eye', () => {
    const next = emitSound(
      afterEvents(game),
      sound({ x: 300, y: 300, verb: 'roll', surface: 'stone' }),
    )
    expect([next.waves.length, next.pending]).toStrictEqual([1, []])
  })

  it('reaches a chime in range', () => {
    const next = emitSound(afterEvents(game), sound({ x: 300, y: 300, verb: 'yell', intensity: 0 }))
    expect(next.pending.map((item) => item.kind)).toStrictEqual(['strike'])
  })

  it('keeps no more ink than the limit', () => {
    const loud = sound({ verb: 'yell', intensity: 1 })
    const next = Array.from({ length: 40 }).reduce<Game>(
      (state) => emitSound(state, loud),
      afterEvents(quiet),
    )
    expect(next.strokes.length).toBeLessThanOrEqual(5000)
  })
})

describe('strikeChime', () => {
  it('rings a chime for 8 seconds after a yell', () => {
    const next = strikeChime(afterEvents(game), 0, 'yell')
    expect([next.chimes[0]?.remaining, eventKinds(next)]).toStrictEqual([8, ['resonance']])
  })

  it('rings only the struck chime', () => {
    const second = { x: 600, y: 200, radius: 16, remaining: 0, pulseTimer: 0, revealed: 0 }
    const pair = { ...afterEvents(game), chimes: [...game.chimes, second] }
    const next = strikeChime(pair, 1, 'pebble')
    expect(next.chimes.map((chime) => chime.remaining)).toStrictEqual([0, 8])
  })

  it('does not ring for a tap', () => {
    const next = strikeChime(afterEvents(game), 0, 'tap')
    expect([next.chimes[0]?.remaining, eventKinds(next)]).toStrictEqual([0, []])
  })

  it('reports a strike that breaks the contract', () => {
    const next = strikeChime(afterEvents(game), 0, 'shout' as SoundVerb)
    expect(eventKinds(next)).toStrictEqual(['violation'])
  })

  it('ignores a chime that is not there', () => {
    const next = strikeChime(afterEvents(game), 5, 'pebble')
    expect(next.chimes).toStrictEqual(game.chimes)
  })
})
