import { describe, expect, it } from 'vitest'
import {
  colorOf,
  joinParty,
  meetPartner,
  nameFrom,
  partnerTurn,
  placeWanderer,
  poseOf,
  roomEnds,
  seatGuest,
} from '../together'
import { tunings } from '../party.tunings'
import type { Game, PartnerPose } from '../types'
import { faultsOf, idle, room, run, settled } from './fixtures'

const dt = 1 / 60
const base = settled({ ...room, enemies: [] })
const host = joinParty(base, true, 0)
const pose: PartnerPose = { ...poseOf(base), x: 300, y: 470 }

describe('names', () => {
  it('keeps a typed name without its spaces, and knows no name', () => {
    expect([
      nameFrom('  Ada  ').value,
      nameFrom('').value,
      nameFrom('Ada Lovelaces').value,
    ]).toStrictEqual(['Ada', undefined, undefined])
  })

  it('reports a name that is not text', () => {
    const odd = { trim: () => 5 } as unknown as string
    expect(nameFrom(odd).faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual([
      'check_name',
    ])
  })
})

describe('footing', () => {
  it('keeps the last place where the wanderer stood, and sends it with the pose', () => {
    const stood = partnerTurn(host, dt)
    const jumped = partnerTurn(
      { ...stood, player: { ...stood.player, grounded: false, x: 999 } },
      dt,
    )
    expect([stood.party?.footing, jumped.party?.footing, poseOf(jumped).footing]).toStrictEqual([
      { x: host.player.x, y: host.player.y },
      { x: host.player.x, y: host.player.y },
      { x: host.player.x, y: host.player.y },
    ])
  })

  it('keeps no footing for a game that is not shared', () => {
    expect(partnerTurn(base, dt).party).toBeUndefined()
  })

  it('reports a wanderer that is in no place', () => {
    const lost = { ...host, player: { ...host.player, x: 'far' as unknown as number } }
    expect(faultsOf(partnerTurn(lost, dt))).toStrictEqual(['note_footing'])
  })

  it('brings a wanderer back beside the partner nearest to the exit, or else at the start', () => {
    const start = { x: 80, y: 330 }
    const exit = { x: 900, y: 200, w: 40, h: 80 }
    const at = (x: number) => ({ pose: { ...pose, footing: { x, y: 240 } }, present: true })
    expect([
      placeWanderer(start, exit, [at(300), at(700), at(500)]).value,
      placeWanderer(start, exit, [at(300), { ...at(700), present: false }]).value,
      placeWanderer(start, exit, [{ ...at(700), pose: { ...pose, home: true } }]).value,
      placeWanderer(start, exit, [{ pose, present: true }]).value,
      placeWanderer(start, exit, []).value,
    ]).toStrictEqual([{ x: 700, y: 240 }, { x: 300, y: 240 }, start, start, start])
  })

  it('reports a start that is in no place', () => {
    const start = { x: 'far' as unknown as number, y: 330 }
    const exit = { x: 900, y: 200, w: 40, h: 80 }
    expect(
      placeWanderer(start, exit, []).faults.map((fault) => fault.split(':', 1)[0]),
    ).toStrictEqual(['place_wanderer'])
  })
})

describe('a room of four', () => {
  it('seats each guest in a free seat, and turns a guest away from a full room', () => {
    expect([
      seatGuest([0]).value,
      seatGuest([0, 1, 3]).value,
      seatGuest([0, 1, 2, 3]).value,
    ]).toStrictEqual([1, 2, undefined])
  })

  it('reports a seat that is out of the room', () => {
    expect(seatGuest([0, 9]).faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual([
      'seat_guest',
    ])
  })

  it('gives each seat its own color, and reports a seat out of the room', () => {
    const colors = [0, 1, 2, 3].map((seat) => colorOf(seat).value)
    expect([new Set(colors).size, colors, colorOf(7).faults.length]).toStrictEqual([
      4,
      [...tunings.palette],
      1,
    ])
  })

  it('ends the room when the host leaves, and plays on when a guest leaves', () => {
    const odd = 'yes' as unknown as boolean
    expect([
      roomEnds(false).value,
      roomEnds(true).value,
      roomEnds(odd).faults.length,
    ]).toStrictEqual([true, false, 1])
  })

  it('ends a level when each living partner is at the threshold', () => {
    const atExit = (game: Game): Game => ({ ...game, player: { ...game.player, x: 910, y: 470 } })
    const home = { ...pose, home: true }
    const two = meetPartner(meetPartner(host, 1, home), 2, home)
    const dead = meetPartner(two, 3, { ...pose, alive: false })
    const playing = meetPartner(two, 3, pose)
    expect([two, dead, playing].map((game) => run(atExit(game), idle, 1).status)).toStrictEqual([
      'escaped',
      'escaped',
      'home',
    ])
  })
})
