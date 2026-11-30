import type { EchoNote, Stroke } from './types'

const tempo = 72
export const grid = 60 / tempo / 8
export const tonic = 130.81

const scale: readonly number[] = [0, 3, 5, 7, 10]
const topDegree = 12
const noteLimit = 8

const modulo = (value: number, base: number): number => ((value % base) + base) % base

export const pitchOf = (degree: number, base: number = tonic): number => {
  const octave = Math.floor(degree / scale.length)
  const step = scale[modulo(degree, scale.length)] as number
  return base * 2 ** (octave + step / 12)
}

export const nearestDegree = (frequency: number, base: number = tonic): number => {
  const steps = 12 * Math.log2(frequency / base)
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

export const onBeat = (time: number): number => Math.max(0, Math.ceil(time / grid - 1e-9)) * grid

export const echoNotes = (strokes: readonly Stroke[], time: number): readonly EchoNote[] => {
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
      degree: topDegree - index,
      mat: stroke.mat,
    }))
}
