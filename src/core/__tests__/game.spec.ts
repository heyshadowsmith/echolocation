import { describe, expect, it } from 'vitest'
import { createGame, stepGame } from '../game'
import { createHunter } from '../hunters'
import type { Controls, Game } from '../types'
import { collect, eventKinds, idle, quietRoom, room, run, settled } from './fixtures'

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

  it('throws one pebble for each press, after a cooldown', () => {
    const game = settled(quietRoom)
    const kinds = collect(game, { ...idle, pebble: true }, 40)
    const again = collect(run(game, { ...idle, pebble: true }, 1), idle, 1)
    expect([kinds.filter((kind) => kind === 'throw').length, again]).toStrictEqual([1, []])
  })

  it('throws no pebble while the arm rests', () => {
    const rested = { ...settled(quietRoom), player: { ...settled(quietRoom).player, cooldown: 1 } }
    expect(run(rested, { ...idle, pebble: true }, 1).pebbles).toStrictEqual([])
  })

  it('rings a chime that a pebble strikes, and the chime pulses', () => {
    const game = settled({ ...quietRoom, chimes: [{ x: 200, y: 480, radius: 16 }] })
    const aim = { x: 400, y: 478 }
    const kinds = collect(game, { ...idle, pebble: true, aim }, 120)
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

  it('paints an imprint of a hunter where the echo finds it, with an echo event', () => {
    const hunted = settled(room)
    const hunter = hunted.hunters[0] ?? createHunter({ x: 0, y: 0, minX: 0, maxX: 0 })
    const wave = {
      x: hunter.x + 17,
      y: hunter.y + 20,
      radius: 300,
      born: hunted.time,
      verb: 'tap' as const,
    }
    const next = stepGame({ ...hunted, waves: [wave] }, idle, 1 / 60)
    expect([next.imprints.length, next.imprints[0]?.born, eventKinds(next)]).toStrictEqual([
      1,
      next.time,
      ['echo'],
    ])
  })

  it('lets an imprint dry and vanish like ink', () => {
    const hunted = settled(room)
    const hunter = hunted.hunters[0] ?? createHunter({ x: 0, y: 0, minX: 0, maxX: 0 })
    const old = { ...hunted, imprints: [{ hunter, born: hunted.time - 5 }] }
    expect(stepGame(old, idle, 1 / 60).imprints).toStrictEqual([])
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
