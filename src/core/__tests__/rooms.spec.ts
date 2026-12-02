import { describe, expect, it } from 'vitest'
import { demoSound } from '../rooms'
import { openWall, wallBreaks } from '../secrets'
import { emitSound, strikeChime } from '../sounds'
import { tunings } from '../echoes.tunings'
import type { Game, GameEvent, Lock, Sound } from '../types'
import { gate, level, wall } from './room-level'
import { eventKinds, fresh, idle, room, run } from './fixtures'

const game = fresh(level, 0)
const sound = (verb: Sound['verb'], x: number, y = 480): Sound => ({
  x,
  y,
  verb,
  surface: 'stone',
  intensity: 1,
})
const faultsOf = (current: Game) =>
  current.events
    .filter(
      (event): event is Extract<GameEvent, { kind: 'violation' }> => event.kind === 'violation',
    )
    .map((event) => event.message.split(':', 1)[0])
const later = (current: Game, seconds: number) => run(current, idle, Math.round(seconds * 60))

describe('hollow walls', () => {
  it('break when the ripple of a clap reaches them, and stop blocking the way', () => {
    const opened = later(emitSound(game, sound('clap', 400)), 0.5)
    expect([opened.walls[0]?.open, opened.level.platforms.includes(wall)]).toStrictEqual([
      true,
      false,
    ])
  })

  it('stand when a tap reaches them', () => {
    expect(later(emitSound(game, sound('tap', 500)), 0.5).walls[0]?.open).toBe(false)
  })

  it('report a sound that nobody knows', () => {
    const heard = wallBreaks(game, sound('shout' as Sound['verb'], 500), {
      radius: 200,
      at: () => 0,
    })
    expect(heard.map((item) => item.kind)).toStrictEqual(['violation', 'violation'])
  })
})

describe('opening a wall', () => {
  it('changes nothing for a wall that is open already, or that is not there', () => {
    const opened = openWall(game, 0)
    expect([openWall(opened, 0), openWall(game, 5)]).toStrictEqual([opened, game])
  })
})

describe('echo stones', () => {
  it('are found when the wanderer touches them, and stay found', () => {
    const found = run(game, idle, 30)
    expect([
      found.stones[0]?.found,
      eventKinds(run(game, idle, 1)).includes('found'),
    ]).toStrictEqual([true, true])
  })

  it('stay hidden away from the wanderer, until a wave shows them', () => {
    const far = fresh({ ...level, stones: [{ x: 600, y: 300 }] }, 0)
    const shown = later(emitSound(far, sound('clap', 600, 320)), 0.2)
    expect([shown.stones[0]?.found, (shown.stones[0]?.revealed ?? 0) > 0]).toStrictEqual([
      false,
      true,
    ])
  })

  it('report a stone in a broken state', () => {
    const broken = {
      ...game,
      stones: [{ x: 115, y: 485, found: 'yes' as unknown as boolean, revealed: 0 }],
    }
    expect(faultsOf(run(broken, idle, 1))).toContain('touch_stone')
  })
})

describe('chime locks', () => {
  const entered = run(game, idle, 1)

  it('show their order to a wanderer who enters, one bell at a time', () => {
    const bells = collectBells(entered, 3)
    expect([entered.locks[0]?.shown, bells]).toStrictEqual([true, [800, 400, 600]])
  })

  it('open when their bells are tapped in the order, and let the wanderer through', () => {
    const struck = [2, 0, 1].reduce((current, bell) => strikeChime(current, bell, 'tap'), entered)
    expect([struck.locks[0]?.open, struck.level.platforms.includes(gate)]).toStrictEqual([
      true,
      false,
    ])
  })

  it('start the order again, and show it again, after a wrong bell', () => {
    const wrong = strikeChime(strikeChime(entered, 2, 'tap'), 1, 'tap')
    expect([wrong.locks[0]?.progress, wrong.locks[0]?.shown]).toStrictEqual([0, false])
  })

  it('ignore a clap on a bell, and a bell that belongs to no lock', () => {
    const clapped = strikeChime(entered, 2, 'clap')
    const loose = fresh({ ...level, locks: [] }, 0)
    expect([
      clapped.locks[0]?.progress,
      strikeChime(loose, 0, 'clap').chimes[0]?.remaining,
    ]).toStrictEqual([0, 8])
  })

  it('stay open once open', () => {
    const struck = [2, 0, 1].reduce((current, bell) => strikeChime(current, bell, 'tap'), entered)
    expect(strikeChime(struck, 2, 'tap').locks[0]).toStrictEqual(struck.locks[0])
  })

  it('report a lock in a broken state', () => {
    const lock = entered.locks[0] as Lock
    const broken = { ...entered, locks: [{ ...lock, progress: 7 }] }
    const hidden = { ...game, locks: [{ ...lock, shown: 'no' as unknown as boolean }] }
    expect([faultsOf(strikeChime(broken, 2, 'tap')), faultsOf(run(hidden, idle, 1))]).toStrictEqual(
      [['try_lock'], ['show_lock']],
    )
  })
})

describe('two locks that share a bell', () => {
  it('both move on when it rings', () => {
    const lock = game.locks[0] as Lock
    const both = { ...run(game, idle, 1), locks: [lock, lock] }
    expect(strikeChime(both, 2, 'tap').locks.map((item) => item.progress)).toStrictEqual([1, 1])
  })

  it('show no bell that is not there', () => {
    expect(demoSound(game, 9)).toStrictEqual([])
  })
})

describe('echo halls', () => {
  it('send a sound back from across the hall, once', () => {
    const tapped = emitSound(game, sound('tap', 250))
    const echoed = later(tapped, tunings.echoDelay + 0.1)
    expect([
      soundsAt(tapped, tunings.echoDelay + 0.1),
      echoed.pending.some((item) => item.kind === 'echo'),
    ]).toStrictEqual([[380], false])
  })

  it('report a sound in no place', () => {
    expect(faultsOf(emitSound(game, sound('tap', 'far' as unknown as number)))).toContain(
      'echo_sound',
    )
  })
})

describe('dark runs', () => {
  it('make the ink of a sound fade almost at once', () => {
    const dark = emitSound(game, sound('tap', 800))
    const light = emitSound(game, sound('tap', 600))
    const last = (current: Game) =>
      Math.max(...current.strokes.slice(game.strokes.length).map((stroke) => stroke.lasts))
    expect([last(dark) < 1, last(light) >= 1]).toStrictEqual([true, true])
  })
})

describe('eyes and hunters', () => {
  it('let the roll of an eye reach a hunter, but not a chime', () => {
    const near = fresh({ ...room, enemies: [{ x: 300, y: 460, minX: 40, maxX: 420 }] }, 0)
    const rolled = emitSound(near, { ...sound('roll', 300, 320), surface: 'air' })
    expect(rolled.pending.map((item) => item.kind)).toStrictEqual(['alert'])
  })
})

type Heard = Extract<GameEvent, { kind: 'sound' }>

function soundsBy(
  start: Game,
  seconds: number,
  pick: (event: Heard) => boolean,
): readonly number[] {
  return Array.from({ length: Math.round(seconds * 60) }).reduce<{
    game: Game
    xs: readonly number[]
  }>(
    (state) => {
      const next = run(state.game, idle, 1)
      const xs = next.events
        .filter((event): event is Heard => event.kind === 'sound' && pick(event))
        .map((event) => event.x)
      return { game: next, xs: [...state.xs, ...xs] }
    },
    { game: start, xs: [] },
  ).xs
}

function collectBells(start: Game, seconds: number): readonly number[] {
  return soundsBy(start, seconds, (event) => event.verb === 'chime')
}

function soundsAt(start: Game, seconds: number): readonly number[] {
  return soundsBy(start, seconds, (event) => event.source.echo === true)
}
