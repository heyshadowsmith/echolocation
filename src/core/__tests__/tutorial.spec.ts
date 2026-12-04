import { describe, expect, it } from 'vitest'
import { readHints } from '../rooms'
import { emitSound } from '../sounds'
import { tutorial } from '../tutorial'
import type { Hint } from '../types'
import { collect, faultsOf, fresh, idle, quietRoom, room, run } from './fixtures'

const at = (x: number) => {
  const game = fresh(tutorial, 0)
  return readHints({ ...game, player: { ...game.player, x } })
}

describe('the tutorial', () => {
  it('shows the hint of the area where the wanderer is', () => {
    expect([at(100).hint?.text, at(800).hint?.text]).toStrictEqual([
      tutorial.hints?.[0]?.text,
      tutorial.hints?.[1]?.text,
    ])
  })

  it('shows a hint at the start of play, and none in a cavern without hints', () => {
    expect([
      run(fresh(tutorial, 0), idle, 1).hint,
      run(fresh(quietRoom, 0), idle, 1).hint,
    ]).toStrictEqual([tutorial.hints?.[0], undefined])
  })

  it('has a touch text for each hint, and covers the cave from start to exit', () => {
    const hints = tutorial.hints ?? []
    const covered = (x: number) => hints.some((hint) => x >= hint.x && x <= hint.x + hint.w)
    expect([
      hints.every((hint) => hint.touch.length > 0),
      [tutorial.spawn.x, tutorial.exit.x].every((x) => covered(x)),
      tutorial.stones.length,
      tutorial.flares.length,
    ]).toStrictEqual([true, true, 1, 1])
  })

  it('keeps the hunters of a lesson deaf to a yell', () => {
    const alerts = (lesson: boolean) => {
      const game = fresh({ ...room, lesson }, 0)
      const yelled = emitSound(game, {
        x: 760,
        y: 470,
        verb: 'yell',
        surface: 'stone',
        intensity: 1,
      })
      return collect(yelled, idle, 90).filter((kind) => kind === 'alert').length
    }
    expect([alerts(true), alerts(false) > 0]).toStrictEqual([0, true])
  })

  it('reports a hint in no place', () => {
    const odd: Hint = { x: NaN, y: 0, w: 10, h: 10, text: 'a', touch: 'a' }
    const game = fresh({ ...quietRoom, hints: [odd] }, 0)
    expect(faultsOf(readHints(game))).toStrictEqual(['read_hint'])
  })
})
