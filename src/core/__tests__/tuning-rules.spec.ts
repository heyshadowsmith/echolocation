import { describe, expect, it } from 'vitest'
import { dropPebble } from '../acts'
import { runOperation } from '../contracts/creatures/creatures.generated'
import { creatures } from '../creatures'
import { joinGaps, keptStrokes } from '../sonar'

const faultsOf = (judged: { faults: readonly string[] }) =>
  judged.faults.map((fault) => fault.split(':', 1)[0])

describe('the sizes of the bodies', () => {
  it('gives the wanderer, a hunter and a pebble their sizes', () => {
    expect(
      (['wanderer', 'hunter', 'pebble'] as const).map((body) =>
        runOperation(creatures, 'size_body', { body }),
      ),
    ).toMatchObject([
      { value: { w: 18, h: 30 } },
      { value: { w: 34, h: 40 } },
      { value: { w: 6, h: 6 } },
    ])
  })
})

describe('the rules of the ink and the pebbles', () => {
  it('pulls a pebble down, and keeps and joins strokes', () => {
    expect([
      dropPebble(0, 0.25).value,
      keptStrokes(6000).value,
      joinGaps([10, 60]).value,
    ]).toStrictEqual([350, 5000, [true, false]])
  })

  it('reports a broken drop, count or gap, and keeps going', () => {
    expect([
      faultsOf(dropPebble(0, 0)),
      faultsOf(keptStrokes(-1)),
      faultsOf(joinGaps([-1])),
      joinGaps([-1]).value,
    ]).toStrictEqual([['drop_pebble'], ['keep_strokes'], ['join_hits'], [false]])
  })
})
