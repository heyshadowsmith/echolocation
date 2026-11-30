import { describe, expect, it } from 'vitest'
import { echoNotes, grid, nearestDegree, onBeat, pitchOf, tonic } from '../music'
import type { Stroke } from '../types'

const stroke = (born: number, mat: Stroke['mat'] = 'stone'): Stroke => ({
  x1: 0,
  y1: 0,
  x2: 1,
  y2: 0,
  mat,
  born,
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
