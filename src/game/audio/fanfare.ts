import { grid, pitchOf } from '@/core/music'
import type { Key } from '@/core/types'
import { harp } from './harp'
import { beat, currentKey, felt, glass, useKey } from './instruments'
import { placeAt, type Mixer } from './mixer'

type Line = readonly (readonly [step: number, degree: number])[]

const melody: Line = [
  [0, 9],
  [4, 11],
  [8, 13],
  [12, 14],
]

const bass: Line = [
  [0, 4],
  [12, 0],
]

const bloom = [16, 18, 21]
const finale = 12

const brightOf = (key: Key): Key => ({ root: key.root, mode: 'lydian' })

export const playFanfare = (mixer: Mixer) => {
  const home = currentKey()
  const key = brightOf(home)
  const out = placeAt(mixer, { pan: 0, level: 1, wet: 0.55 })
  const start = beat(mixer)
  useKey(key)
  for (const [step, degree] of melody) {
    const accent = step % 8 === 0 ? 0.2 : 0.15
    harp(mixer, out, { at: start + step * grid, frequency: pitchOf(degree, key), peak: accent })
  }
  for (const [step, degree] of bass)
    felt(mixer, out, { at: start + step * grid, degree, peak: 0.2 })
  for (const [index, degree] of bloom.entries()) {
    glass(mixer, out, { at: start + (finale + index) * grid, degree, peak: 0.07 })
  }
  useKey(home)
}
