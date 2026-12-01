import { describe, expect, it } from 'vitest'
import { createGame } from '../game'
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
    const game = { ...createGame(quietRoom, 0), events: [] }
    const wave = { x: 0, y: 0, radius: 0, born: 0, verb: 'tap' as const }
    const after = fadeWorld({ ...game, waves: [wave] }, 1 / 60)
    expect([eventKinds(after), after.waves]).toStrictEqual([['violation'], []])
  })
})
