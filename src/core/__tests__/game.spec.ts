import { describe, expect, it } from 'vitest'
import { createGame, stepGame } from '../game'
import { createHunter } from '../hunters'
import type { Controls, Game, GameEvent } from '../types'
import { collect, eventKinds, idle, quietRoom, room, run, settled } from './fixtures'

type Violation = Extract<GameEvent, { kind: 'violation' }>

const press = (game: Game, controls: Controls, held: number): Game =>
  run(run(game, controls, held), idle, 1)

const soundsOf = (game: Game) => game.events.filter((event) => event.kind === 'sound')

describe('createGame', () => {
  it('starts with a soft pulse that shows the cavern around the player', () => {
    const game = createGame(room, 2)
    expect([game.status, game.deaths, game.waves.length, eventKinds(game)]).toStrictEqual([
      'playing',
      2,
      1,
      ['sound'],
    ])
  })
})

describe('stepGame', () => {
  it('counts the time after a death, and does not move the player', () => {
    const dead = { ...settled(quietRoom), status: 'dead' as const }
    const next = stepGame(dead, { ...idle, right: true }, 0.5)
    expect([next.statusTime, next.player.x]).toStrictEqual([0.5, dead.player.x])
  })

  it('reports a move that breaks the movement contract as a violation', () => {
    const faults = stepGame(settled(quietRoom), idle, 0)
      .events.filter((event): event is Violation => event.kind === 'violation')
      .map((event) => event.message.split(':', 1)[0])
    expect(faults).toStrictEqual([
      'steer',
      'count_grace',
      'fall',
      'voice',
      'cool_arm',
      'light_exit',
    ])
  })

  it('sends a tap pulse for a short press', () => {
    const game = press(settled(quietRoom), { ...idle, pulse: true }, 3)
    expect(soundsOf(game).map((event) => event.radius)).toStrictEqual([210])
  })

  it('sends a charged clap for a long press', () => {
    const game = press(settled(quietRoom), { ...idle, pulse: true }, 45)
    const radius = soundsOf(game)[0]?.radius ?? 0
    expect([radius > 210, radius < 650]).toStrictEqual([true, true])
  })

  it('sends the widest clap for a full charge', () => {
    const game = press(settled(quietRoom), { ...idle, pulse: true }, 200)
    expect(soundsOf(game).map((event) => event.radius)).toStrictEqual([650])
  })

  it('reports a jump', () => {
    const kinds = collect(settled(quietRoom), { ...idle, jump: true }, 2)
    expect(kinds).toContain('jump')
  })

  it('reports a flap in the air, with a soft sound that a hunter can hear', () => {
    const jumped = run(settled(quietRoom), { ...idle, jump: true }, 12)
    const flapped = run(run(jumped, idle, 1), { ...idle, jump: true }, 1)
    const radii = soundsOf(flapped).map((event) => event.radius)
    expect([eventKinds(flapped).includes('flap'), radii]).toStrictEqual([true, [180]])
  })

  it('aims while the pebble button is held, and throws on release', () => {
    const aiming = run(settled(quietRoom), { ...idle, pebble: true }, 40)
    const kinds = collect(aiming, idle, 1)
    expect([aiming.player.aiming, aiming.pebbles, kinds]).toStrictEqual([true, [], ['throw']])
  })

  it('throws along the aim of the stick', () => {
    const aiming = run(settled(quietRoom), { ...idle, pebble: true, aim: { x: 0, y: -1 } }, 3)
    const thrown = run(aiming, idle, 1).pebbles[0]
    expect([thrown?.vx, (thrown?.vy ?? 0) < 0]).toStrictEqual([0, true])
  })

  it('does not walk while it aims, but can jump', () => {
    const start = settled(quietRoom)
    const aiming = run(start, { ...idle, pebble: true, right: true, jump: true }, 10)
    expect([aiming.player.x, aiming.player.aiming, aiming.player.y < start.player.y]).toStrictEqual(
      [start.player.x, true, true],
    )
  })

  it('cannot aim again while the arm rests', () => {
    const thrown = run(run(settled(quietRoom), { ...idle, pebble: true }, 2), idle, 1)
    expect(run(thrown, { ...idle, pebble: true }, 1).player.aiming).toBe(false)
  })

  it('rings a chime that a pebble strikes, and the chime pulses', () => {
    const game = settled({ ...quietRoom, chimes: [{ x: 200, y: 480, radius: 16 }] })
    const aim = { x: 1, y: 0 }
    const kinds = collect(run(game, { ...idle, pebble: true, aim }, 2), idle, 120)
    expect(kinds).toContain('resonance')
    expect(kinds.filter((kind) => kind === 'sound').length).toBeGreaterThan(1)
  })

  it('lets a hunter hear a clap and charge', () => {
    const game = { ...settled(room), player: { ...settled(room).player, x: 650, y: 400 } }
    const kinds = collect(game, { ...idle, pulse: true }, 2)
    const after = collect(run(game, { ...idle, pulse: true }, 2), idle, 60)
    expect([kinds.includes('alert'), after.includes('alert')]).toStrictEqual([false, true])
  })

  it('alerts only the hunter that hears the sound', () => {
    const far = createHunter({ x: 40, y: 460, minX: 30, maxX: 200 })
    const hunted = settled(room)
    const game = {
      ...hunted,
      hunters: [...hunted.hunters, far],
      player: { ...hunted.player, x: 750, y: 470 },
    }
    const after = run(run(game, { ...idle, pulse: true }, 20), idle, 20)
    expect(after.hunters.map((hunter) => hunter.mode !== 'patrol')).toStrictEqual([true, false])
  })

  it('places the screech of an alert at the hunter', () => {
    const game = settled(room)
    const target = { x: 760, y: 480 }
    const pending = [{ kind: 'alert', at: 0, hunter: 0, target } as const]
    const alert = stepGame({ ...game, pending }, idle, 1 / 60).events.find(
      (event) => event.kind === 'alert',
    )
    expect(alert).toStrictEqual({
      kind: 'alert',
      x: 760,
      y: 480,
      hunter: { x: (game.hunters[0]?.x ?? 0) + 17, y: 480 },
    })
  })

  it('places the screech at the sound when the hunter is gone', () => {
    const target = { x: 760, y: 480 }
    const pending = [{ kind: 'alert', at: 0, hunter: 9, target } as const]
    const alert = stepGame({ ...settled(quietRoom), pending }, idle, 1 / 60).events.find(
      (event) => event.kind === 'alert',
    )
    expect(alert).toStrictEqual({ kind: 'alert', x: 760, y: 480, hunter: target })
  })

  it('lets the player walk silently through a hunter on patrol', () => {
    const hunted = settled(room)
    const start = { ...hunted, player: { ...hunted.player, x: 740, y: 470 } }
    const walked = run(start, { ...idle, right: true }, 60)
    expect([walked.status === 'dead', walked.hunters[0]?.mode]).toStrictEqual([false, 'patrol'])
  })

  it('rolls its eyes, which clatter and kill on touch', () => {
    const level = { ...quietRoom, eyes: [{ x: 200, y: 488, minX: 40, maxX: 420 }] }
    const start = createGame(level, 0)
    const kinds = collect(start, idle, 30)
    const touched = run({ ...start, player: { ...start.player, x: 230, y: 470 } }, idle, 20)
    expect([kinds.includes('sound'), touched.status]).toStrictEqual([true, 'dead'])
  })

  it('calms a hunter that ends its search, with a calm event at the hunter', () => {
    const hunted = settled(room)
    const searching = hunted.hunters.map((hunter) => ({
      ...hunter,
      mode: 'search' as const,
      timer: 0.01,
    }))
    const next = stepGame({ ...hunted, hunters: searching }, idle, 1 / 60)
    const calm = next.events.find((event) => event.kind === 'calm')
    expect([next.hunters[0]?.mode, calm?.kind]).toStrictEqual(['patrol', 'calm'])
  })

  it('stays quiet while a hunter keeps searching', () => {
    const hunted = settled(room)
    const searching = hunted.hunters.map((hunter) => ({
      ...hunter,
      mode: 'search' as const,
      timer: 1,
    }))
    expect(eventKinds(stepGame({ ...hunted, hunters: searching }, idle, 1 / 60))).toStrictEqual([])
  })

  it('lights the exit when a wave reaches it', () => {
    const game = { ...settled(quietRoom), player: { ...settled(quietRoom).player, x: 800 } }
    const lit = run(press(game, { ...idle, pulse: true }, 3), idle, 20)
    expect(lit.exitLit).toBeGreaterThan(0)
  })

  it('lets the ink and the waves fade', () => {
    const game = run(settled(quietRoom), idle, 60 * 6)
    expect([game.waves, game.strokes]).toStrictEqual([[], []])
  })

  it('kills the player who falls on a hazard', () => {
    const game = { ...settled(quietRoom), player: { ...settled(quietRoom).player, x: 660, y: 500 } }
    expect(run(game, idle, 30).status).toBe('dead')
  })
})
