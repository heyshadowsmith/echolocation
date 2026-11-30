import type { EchoNote, Key, ModeName, Stroke } from './types'

const tempo = 72
export const grid = 60 / tempo / 8
export const tonic = 130.81

const modes: Readonly<Record<ModeName, readonly number[]>> = {
  minor: [0, 3, 5, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  wholetone: [0, 2, 4, 6, 8, 10],
}

export const defaultKey: Key = { root: 0, mode: 'minor' }
const noteLimit = 8

const modulo = (value: number, base: number): number => ((value % base) + base) % base

export const scaleOf = (key: Key): readonly number[] => modes[key.mode]

const baseOf = (key: Key): number => tonic * 2 ** (key.root / 12)

export const pitchOf = (degree: number, key: Key = defaultKey): number => {
  const scale = scaleOf(key)
  const octave = Math.floor(degree / scale.length)
  const step = scale[modulo(degree, scale.length)] as number
  return baseOf(key) * 2 ** (octave + step / 12)
}

export const nearestDegree = (frequency: number, key: Key = defaultKey): number => {
  const scale = scaleOf(key)
  const steps = 12 * Math.log2(frequency / baseOf(key))
  const octave = Math.floor(steps / 12)
  const within = steps - octave * 12
  const index = scale.reduce(
    (best, step, at) =>
      Math.abs(step - within) < Math.abs((scale[best] as number) - within) ? at : best,
    0,
  )
  const above = Math.abs(12 - within) < Math.abs((scale[index] as number) - within)
  return (octave + Number(above)) * scale.length + (above ? 0 : index)
}

export const topDegree = (key: Key): number => scaleOf(key).length * 2 + 2

export const onBeat = (time: number): number => Math.max(0, Math.ceil(time / grid - 1e-9)) * grid

export const echoNotes = (
  strokes: readonly Stroke[],
  time: number,
  key: Key = defaultKey,
): readonly EchoNote[] => {
  const slots = strokes.reduce<ReadonlyMap<number, Stroke>>((found, stroke) => {
    const slot = Math.floor((stroke.born - time) / grid)
    const held = found.get(slot)
    return held === undefined || stroke.born < held.born
      ? new Map([...found, [slot, stroke]])
      : found
  }, new Map())
  return [...slots]
    .sort(([a], [b]) => a - b)
    .slice(0, noteLimit)
    .map(([slot, stroke], index) => ({
      delay: slot * grid,
      degree: topDegree(key) - index,
      mat: stroke.mat,
    }))
}

export const chordBeats = 8

const progressions: Readonly<Record<ModeName, readonly number[]>> = {
  minor: [0, 3, 1, 4],
  dorian: [0, 6, 3, 4],
  phrygian: [0, 1, 6, 5],
  lydian: [0, 1, 5, 1],
  wholetone: [0, 1, 2, 1],
}

export const progressionOf = (key: Key): readonly number[] => progressions[key.mode]

export const chordOf = (degree: number): readonly number[] => [degree, degree + 2, degree + 4]

export const chordAt = (bar: number, key: Key): readonly number[] => {
  const progression = progressionOf(key)
  return chordOf(progression[modulo(bar, progression.length)] as number)
}
