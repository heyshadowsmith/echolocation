import { describe, expect, it } from 'vitest'
import { runOperation } from '../contracts/echoes/echoes.generated'
import { echoes } from '../echoes'
import { tunings } from '../echoes.tunings'
import { chordAt, echoNotes, onBeat, pitchOf, tonic } from '../music'
import { rayCount } from '../sonar'
import { tensionOf } from '../tension'
import type { Key, Stroke } from '../types'
import { fadeWorld } from '../world'
import { eventKinds, quietRoom, room, settled } from './fixtures'

const odd: Key = { root: 0, mode: 'bogus' as Key['mode'] }

const stroke: Stroke = {
  x1: 0,
  y1: 0,
  x2: 1,
  y2: 0,
  mat: 'stone',
  born: NaN,
  lasts: 4,
  seed: 0.5,
  nx: 0,
  ny: -1,
}

describe('the echoes contract', () => {
  it('falls back to the root for a note that breaks the contract', () => {
    expect([pitchOf(1.5), pitchOf(0, odd)]).toStrictEqual([tonic, tonic])
  })

  it('keeps a time that breaks the contract', () => {
    expect(onBeat(-1)).toBe(-1)
  })

  it('falls back to the first chord for a mode that breaks the contract', () => {
    expect(chordAt(3, odd)).toStrictEqual([0, 2, 4])
  })

  it('rings no echo for strokes that break the contract', () => {
    expect(echoNotes([stroke], 1)).toStrictEqual([])
  })

  it('casts 48 rays for a radius that breaks the contract', () => {
    expect(rayCount(0)).toBe(48)
  })

  it('stays calm for a threat that breaks the contract', () => {
    const hunted = settled(room)
    const odd = hunted.hunters.map((hunter) => ({ ...hunter, mode: 'sleep' as 'patrol' }))
    expect(tensionOf({ ...hunted, hunters: odd })).toBe(0)
  })

  it('reports a wave that breaks the contract, and lets it go', () => {
    const game = { ...settled(quietRoom), events: [] }
    const wave = { x: 0, y: 0, radius: 0, born: 0, verb: 'tap' as const }
    const after = fadeWorld({ ...game, waves: [wave] }, 1 / 60)
    expect([eventKinds(after), after.waves]).toStrictEqual([['violation'], []])
  })
})

describe('the ridges and the threshold view', () => {
  it('lights the ridges for a clap or a loud sound, and leaves them for a quiet one', () => {
    expect([
      runOperation(echoes, 'light_ridges', { verb: 'clap', radius: 650, current: 0 }),
      runOperation(echoes, 'light_ridges', { verb: 'tap', radius: 210, current: 0.5 }),
    ]).toMatchObject([
      { output: 'lit', value: { strength: 1 } },
      { output: 'unlit', value: { strength: 0.5 } },
    ])
  })

  it('rises over 0.3 seconds and fades over 8', () => {
    const glow = (age: number) => runOperation(echoes, 'glow_ridges', { age, strength: 1 })
    expect([glow(-1), glow(0.15), glow(4.3), glow(9)]).toMatchObject([
      { value: { light: 0 } },
      { value: { light: 0.5 } },
      { value: { light: 0.25 } },
      { value: { light: 0 } },
    ])
  })

  it('pulls the camera back to the whole cave over 2 seconds', () => {
    const view = { scale: 1, whole: 0.25, from_x: 100, from_y: 200, to_x: 2100, to_y: 600 }
    expect([
      runOperation(echoes, 'frame_threshold', { ...view, lingered: 0 }),
      runOperation(echoes, 'frame_threshold', { ...view, lingered: 1 }),
    ]).toMatchObject([
      { value: { amount: 0, scale: 1, thickness: 1, sparse: false } },
      { value: { amount: 0.5, scale: 0.4, x: 1100, y: 400, thickness: 2, sparse: true } },
    ])
  })
})

describe('sweep_cave', () => {
  it('spreads the last ink no slower than a wave', () => {
    expect(runOperation(echoes, 'sweep_cave', { farthest: 1 })).toMatchObject({
      value: { speed: tunings.waveSpeed },
    })
  })
})

describe('the view of effects and echo stones', () => {
  it('shows each effect for as long as its tuning', () => {
    const result = runOperation(echoes, 'time_effect', { effect: 'shards' })
    expect(result.ok && result.value.lasts).toBe(tunings.effects.shards)
  })

  it.each([
    { found: true, revealed: 1, status: 'playing', output: 'taken' },
    { found: false, revealed: 0, status: 'home', output: 'missed' },
    { found: false, revealed: 0.5, status: 'playing', output: 'glimpsed' },
    { found: false, revealed: 0, status: 'playing', output: 'unseen' },
  ] as const)('shows a stone as $output', ({ output, ...input }) => {
    const result = runOperation(echoes, 'show_stone', input)
    expect(result.ok && result.output).toBe(output)
  })
})
