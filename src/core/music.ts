import { runOperation } from './contracts/echoes/echoes.generated'
import { Arguments } from './echoes.numbers'
import { echoes } from './echoes'
import type { EchoNote, Key, Stroke } from './types'

const { outputs } = Arguments
const beat = outputs.snap_to_beat.beat.waits_for_the_grid
const modes = outputs.place_note.note.follows_the_scale.scales
const progressions = outputs.chord_at.chord.follows_the_progression.progressions

export const grid = 60 / beat.tempo / beat.slices
export const tonic = 130.81

export const defaultKey: Key = { root: 0, mode: 'minor' }

export const scaleOf = (key: Key): readonly number[] => modes[key.mode]

const baseOf = (key: Key): number => tonic * 2 ** (key.root / 12)

export const pitchOf = (degree: number, key: Key = defaultKey): number => {
  const result = runOperation(echoes, 'place_note', { degree, root: key.root, mode_name: key.mode })
  return tonic * 2 ** ((result.ok ? result.value.semitones : key.root) / 12)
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

export const onBeat = (time: number): number => {
  const result = runOperation(echoes, 'snap_to_beat', { time })
  return result.ok ? result.value.at : time
}

export const echoNotes = (
  strokes: readonly Stroke[],
  time: number,
  key: Key = defaultKey,
): readonly EchoNote[] => {
  const slotOf = (stroke: Stroke): number => Math.floor((stroke.born - time) / grid)
  const result = runOperation(echoes, 'order_echoes', {
    slots: strokes.map((stroke) => slotOf(stroke)),
  })
  const slots = result.ok ? result.value.slots : []
  const earliest = [...strokes].sort((a, b) => a.born - b.born)
  return slots.flatMap((slot, index) =>
    earliest
      .filter((stroke) => slotOf(stroke) === slot)
      .slice(0, 1)
      .map((stroke) => ({ delay: slot * grid, degree: topDegree(key) - index, mat: stroke.mat })),
  )
}

export const chordBeats = 8

export const progressionOf = (key: Key): readonly number[] => progressions[key.mode]

export const chordOf = (degree: number): readonly number[] => [degree, degree + 2, degree + 4]

export const chordAt = (bar: number, key: Key): readonly number[] => {
  const result = runOperation(echoes, 'chord_at', { bar, mode_name: key.mode })
  return result.ok ? result.value.degrees : chordOf(0)
}
