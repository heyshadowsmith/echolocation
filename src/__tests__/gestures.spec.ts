import { describe, expect, it } from 'vitest'
import { classify, slingshot } from '@/game/gestures'

describe('classify', () => {
  it('waits while the finger stays near where it landed', () => {
    expect(classify('pending', { dx: 2, dy: -3 })).toBe('pending')
  })

  it('marks a finger that starts to move, so that it does not jump', () => {
    expect([
      classify('pending', { dx: 4, dy: -6 }),
      classify('moving', { dx: 2, dy: -3 }),
    ]).toStrictEqual(['moving', 'moving'])
  })

  it('turns a fresh jump into a swipe or a pull, but not a late one', () => {
    expect([
      classify('jump', { dx: 0, dy: -30 }, 0.1),
      classify('jump', { dx: 30, dy: 0 }, 0.1),
      classify('jump', { dx: 0, dy: -30 }, 0.5),
      classify('jump', { dx: 0, dy: -5 }, 0.1),
    ]).toStrictEqual(['pulse', 'aim', 'jump', 'jump'])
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
