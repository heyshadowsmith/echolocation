import { describe, expect, it } from 'vitest'
import { hitWall, wallBreaks } from '../secrets'
import { emitSound } from '../sounds'
import { tunings } from '../echoes.tunings'
import type { Game, GameEvent, Sound, Wall } from '../types'
import { level, wall } from './room-level'
import { collect, eventKinds, fresh, idle, room, run } from './fixtures'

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
  it('shake when the ripple of a pebble reaches them, and still block the way', () => {
    const struck = later(emitSound(game, sound('pebble', 400)), 0.3)
    expect([struck.walls[0]?.state, struck.level.platforms.includes(wall)]).toStrictEqual([
      'struck',
      true,
    ])
  })

  it('shatter a moment after the hit, and stop blocking the way', () => {
    const opened = later(emitSound(game, sound('pebble', 400)), 1)
    expect([opened.walls[0]?.state, opened.level.platforms.includes(wall)]).toStrictEqual([
      'open',
      false,
    ])
  })

  it('take their ink with them when they shatter', () => {
    const onWall = (current: Game) =>
      current.strokes.filter(
        (stroke) =>
          stroke.mat === 'hollow' && stroke.x1 >= wall.x - 2 && stroke.x1 <= wall.x + wall.w + 2,
      ).length
    const lit = later(emitSound(game, sound('yell', 400)), 0.3)
    const opened = later(emitSound(lit, sound('pebble', 400)), 1)
    expect([onWall(lit) > 0, onWall(opened)]).toStrictEqual([true, 0])
  })

  it('mark the hit and the shatter once each', () => {
    const kinds = collect(emitSound(game, sound('pebble', 400)), idle, 60).filter(
      (kind) => kind === 'struck' || kind === 'opened',
    )
    expect(kinds).toStrictEqual(['struck', 'opened'])
  })

  it('stand when a tap reaches them', () => {
    expect(later(emitSound(game, sound('tap', 500)), 0.5).walls[0]?.state).toBe('whole')
  })

  it('stand when a yell reaches them, and show again on the next yell', () => {
    const lit = (current: Game) => current.strokes.some((stroke) => stroke.mat === 'hollow')
    const first = later(emitSound(game, sound('yell', 400)), 0.5)
    const faded = later(first, 30)
    const again = later(emitSound(faded, sound('yell', 400)), 0.5)
    expect([first.walls[0]?.state, lit(first), lit(faded), lit(again)]).toStrictEqual([
      'whole',
      true,
      false,
      true,
    ])
  })

  it('report a sound that nobody knows', () => {
    const heard = wallBreaks(game, sound('shout' as Sound['verb'], 500), {
      radius: 200,
      at: () => 0,
    })
    expect(heard.map((item) => item.kind)).toStrictEqual(['violation', 'violation'])
  })
})

describe('a wall in a state that nobody knows', () => {
  it('reports a violation, and stays as it was', () => {
    const broken = {
      ...game,
      walls: game.walls.map((item) => ({ ...item, state: 'molten' as Wall['state'] })),
    }
    const next = run(broken, idle, 1)
    expect([next.walls[0]?.state, faultsOf(next).includes('shatter_wall')]).toStrictEqual([
      'molten',
      true,
    ])
  })
})

describe('hitting a wall', () => {
  it('changes nothing for a wall that is not whole, or that is not there', () => {
    const struck = run(hitWall(game, 0), idle, 1)
    expect([hitWall(struck, 0), hitWall(game, 5)]).toStrictEqual([struck, game])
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
    const shown = later(emitSound(far, sound('yell', 600, 320)), 0.2)
    expect([shown.stones[0]?.found, (shown.stones[0]?.revealed ?? 0) > 0]).toStrictEqual([
      false,
      true,
    ])
  })

  it('report a stone in a broken state', () => {
    const broken = {
      ...game,
      stones: [{ x: 115, y: 485, found: 'yes' as unknown as boolean, revealed: 0, since: 0 }],
    }
    expect(faultsOf(run(broken, idle, 1))).toContain('touch_stone')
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

function soundsAt(start: Game, seconds: number): readonly number[] {
  return soundsBy(start, seconds, (event) => event.source.echo === true)
}
