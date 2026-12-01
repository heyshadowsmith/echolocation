import { describe, expect, it } from 'vitest'
import { classify, slingshot } from '@/game/gestures'

describe('classify', () => {
  it('waits while the finger stays near where it landed', () => {
    expect(classify('pending', { dx: 5, dy: -8 })).toBe('pending')
  })

  it('reads a swipe up as a pulse', () => {
    expect(classify('pending', { dx: 6, dy: -40 })).toBe('pulse')
  })

  it('reads a pull in any other direction as an aim', () => {
    expect([
      classify('pending', { dx: -40, dy: 10 }),
      classify('pending', { dx: 0, dy: 40 }),
    ]).toStrictEqual(['aim', 'aim'])
  })

  it('keeps a gesture once it has started', () => {
    expect([
      classify('aim', { dx: 0, dy: -60 }),
      classify('pulse', { dx: 0, dy: 60 }),
    ]).toStrictEqual(['aim', 'pulse'])
  })
})

describe('slingshot', () => {
  it('aims away from the pull, stronger as the pull grows', () => {
    const short = slingshot({ dx: 0, dy: 35 })
    const long = slingshot({ dx: 0, dy: 140 })
    expect([short.dx, short.dy, long.dy]).toStrictEqual([-0, -0.5, -1])
  })
})

describe('a broken drag', () => {
  it('keeps the gesture and gives no aim', () => {
    const broken = { dx: NaN, dy: 0 } as const
    expect([classify('pending', { dx: NaN, dy: NaN }), slingshot(broken)]).toStrictEqual([
      'pending',
      { dx: 0, dy: 0 },
    ])
  })
})
