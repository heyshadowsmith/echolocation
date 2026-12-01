import { describe, expect, it } from 'vitest'
import {
  chordAt,
  chordBeats,
  chordOf,
  progressionOf,
  echoNotes,
  grid,
  nearestDegree,
  onBeat,
  pitchOf,
  scaleOf,
  tonic,
  topDegree,
} from '../music'
import type { Key } from '../types'
import type { Stroke } from '../types'

const stroke = (born: number, mat: Stroke['mat'] = 'stone'): Stroke => ({
  x1: 0,
  y1: 0,
  x2: 1,
  y2: 0,
  mat,
  born,
  lasts: 4,
  seed: 0.5,
  nx: 0,
  ny: -1,
})

describe('pitchOf', () => {
  it('walks the minor pentatonic scale from the tonic', () => {
    expect([0, 1, 2, 3, 4].map((degree) => Math.round(pitchOf(degree)))).toStrictEqual([
      131, 156, 175, 196, 233,
    ])
  })

  it('climbs an octave every five degrees, and falls below the tonic', () => {
    expect([pitchOf(5), pitchOf(-5)]).toStrictEqual([tonic * 2, tonic / 2])
  })
})

describe('nearestDegree', () => {
  it('finds the degree of a note in the scale', () => {
    expect([
      nearestDegree(tonic),
      nearestDegree(pitchOf(7)),
      nearestDegree(pitchOf(-2)),
    ]).toStrictEqual([0, 7, -2])
  })

  it('snaps a note between degrees to the nearest one', () => {
    expect(nearestDegree(tonic * 2 ** (1 / 12))).toBe(0)
  })

  it('snaps a note just under the octave up to the next tonic', () => {
    expect(nearestDegree(tonic * 2 ** (11.8 / 12))).toBe(5)
  })
})

describe('onBeat', () => {
  it('waits for the next step of the grid', () => {
    expect([onBeat(0), onBeat(grid * 0.2), onBeat(grid * 3)]).toStrictEqual([0, grid, grid * 3])
  })
})

describe('echoNotes', () => {
  it('plays one note for each slot of the grid, nearest first, down the scale', () => {
    const notes = echoNotes(
      [
        stroke(1 + grid * 2.5),
        stroke(1.01),
        stroke(1.02, 'moss'),
        stroke(1 + grid * 1.2, 'hazard'),
      ],
      1,
    )
    expect(notes).toStrictEqual([
      { delay: 0, degree: 12, mat: 'stone' },
      { delay: grid, degree: 11, mat: 'hazard' },
      { delay: grid * 2, degree: 10, mat: 'stone' },
    ])
  })

  it('keeps the nearest stroke of a slot', () => {
    expect(echoNotes([stroke(1.04, 'moss'), stroke(1.01)], 1)[0]?.mat).toBe('stone')
  })

  it('plays at most eight notes', () => {
    const strokes = Array.from({ length: 20 }, (_, index) => stroke(1 + grid * index))
    expect(echoNotes(strokes, 1)).toHaveLength(8)
  })

  it('plays nothing for a sound that paints nothing', () => {
    expect(echoNotes([], 1)).toStrictEqual([])
  })
})

describe('keys and modes', () => {
  const dorian: Key = { root: 2, mode: 'dorian' }

  it('gives each mode its own scale', () => {
    expect(
      (['minor', 'dorian', 'phrygian', 'lydian', 'wholetone'] as const).map(
        (mode) => scaleOf({ root: 0, mode }).length,
      ),
    ).toStrictEqual([5, 7, 7, 7, 6])
  })

  it('starts the scale on the root of the key', () => {
    expect(pitchOf(0, dorian)).toBeCloseTo(146.83)
  })

  it('climbs an octave after each note of the mode', () => {
    expect(pitchOf(7, dorian)).toBeCloseTo(pitchOf(0, dorian) * 2)
  })

  it('finds the degree of a note in a key', () => {
    expect(nearestDegree(pitchOf(9, dorian), dorian)).toBe(9)
  })

  it('starts the echo melody two octaves up in any mode', () => {
    const notes = echoNotes([stroke(1)], 1, dorian)
    expect([topDegree(dorian), notes[0]?.degree]).toStrictEqual([16, 16])
  })
})

describe('chord progression', () => {
  it('avoids diminished chords in the seven-note modes', () => {
    const diminished = (['dorian', 'phrygian', 'lydian'] as const).flatMap((mode) =>
      progressionOf({ root: 0, mode }).filter((degree) => {
        const key: Key = { root: 0, mode }
        const [root = 0, third = 0, fifth = 0] = chordOf(degree).map(
          (step) => 12 * Math.log2(pitchOf(step, key) / pitchOf(0, key)),
        )
        return Math.round(fifth - root) === 6 && Math.round(third - root) === 3
      }),
    )
    expect(diminished).toStrictEqual([])
  })

  it('walks four chords in each mode', () => {
    expect(
      (['minor', 'dorian', 'phrygian', 'lydian', 'wholetone'] as const).map((mode) =>
        progressionOf({ root: 0, mode }),
      ),
    ).toStrictEqual([
      [0, 3, 1, 4],
      [0, 6, 3, 4],
      [0, 1, 6, 5],
      [0, 1, 5, 1],
      [0, 1, 2, 1],
    ])
  })

  it('stacks every other note of the scale into a chord', () => {
    expect(chordOf(5)).toStrictEqual([5, 7, 9])
  })

  it('loops the progression, also before the first bar', () => {
    const key: Key = { root: 0, mode: 'phrygian' }
    expect([chordAt(0, key), chordAt(1, key), chordAt(4, key), chordAt(-1, key)]).toStrictEqual([
      [0, 2, 4],
      [1, 3, 5],
      [0, 2, 4],
      [5, 7, 9],
    ])
  })

  it('holds each chord for two bars', () => {
    expect(chordBeats).toBe(8)
  })
})
