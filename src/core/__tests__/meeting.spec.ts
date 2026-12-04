import { describe, expect, it } from 'vitest'
import {
  colorOf,
  joinParty,
  meetPartner,
  nameFrom,
  noteFooting,
  placeWanderer,
  poseOf,
  roomEnds,
  seatGuest,
  catchStomp,
  takeWorld,
  worldOf,
} from '../together'
import { createHunter } from '../hunters'
import { tunings } from '../party.tunings'
import type { Game, PartnerPose } from '../types'
import { eventKinds, faultsOf, fresh, idle, room, run, settled } from './fixtures'

const { footing: _footing, ...base }: Game = settled({ ...room, enemies: [] })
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
    const stood = noteFooting(host)
    const jumped = noteFooting({ ...stood, player: { ...stood.player, grounded: false, x: 999 } })
    expect([stood.footing, jumped.footing, poseOf(jumped).footing]).toStrictEqual([
      { x: host.player.x, y: host.player.y },
      { x: host.player.x, y: host.player.y },
      { x: host.player.x, y: host.player.y },
    ])
  })

  it('keeps footing for a game that is not shared, but not on a crumbling ledge', () => {
    const floor = base.player.y + base.player.h
    const ledge = {
      x: base.player.x - 20,
      y: floor,
      w: 80,
      h: 14,
      mat: 'stone' as const,
      crumble: true as const,
    }
    const shaky = { ...base, ledges: [{ platform: ledge, state: 'whole' as const, timer: 0 }] }
    const fallen = { ...base, ledges: [{ platform: ledge, state: 'fallen' as const, timer: 0 }] }
    expect([
      noteFooting(base).footing,
      noteFooting(shaky).footing,
      noteFooting(fallen).footing,
    ]).toStrictEqual([
      { x: base.player.x, y: base.player.y },
      undefined,
      { x: base.player.x, y: base.player.y },
    ])
  })

  it('reports a wanderer that is in no place', () => {
    const lost = { ...host, player: { ...host.player, x: 'far' as unknown as number } }
    expect(faultsOf(noteFooting(lost))).toStrictEqual(['note_footing'])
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
      placeWanderer(start, exit, [at(700)], { x: 420, y: 270 }).value,
    ]).toStrictEqual([
      { x: 700, y: 240 },
      { x: 300, y: 240 },
      start,
      start,
      start,
      { x: 420, y: 270 },
    ])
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

describe('storms, stones and stomps of the host', () => {
  const lit = { ...room, enemies: [], chimes: [], storms: [{ x: 109, y: 485 }] }
  const hunter = createHunter({ x: 300, y: 460, minX: 240, maxX: 400 })

  it('lights the cave on a guest when a seed bursts on the host', () => {
    const lighter = joinParty(fresh(lit, 0), true, 0)
    const guest = joinParty(fresh(lit, 0), false, 1)
    const burst = run(run(run(lighter, idle, 1), { ...idle, pebble: true }, 5), idle, 150)
    const shown = takeWorld(guest, worldOf(burst, 1), 0).value
    const again = takeWorld({ ...shown, events: [] }, worldOf(burst, 2), 1).value
    expect([
      shown.storms[0]?.state,
      shown.lit > 0,
      eventKinds(shown).includes('storm'),
      eventKinds(again).includes('storm'),
    ]).toStrictEqual(['burst', true, true, false])
  })

  it('lets a guest keep the seed in its own hand while the host still sees it lie', () => {
    const host = joinParty(fresh(lit, 0), true, 0)
    const guest = run(joinParty(fresh(lit, 0), false, 1), idle, 1)
    const shown = takeWorld(guest, worldOf(host, 1), 0).value
    expect([shown.storms[0]?.state, shown.player.holding]).toStrictEqual(['held', true])
  })

  it('keeps the storms and stones of a guest when a snapshot has other ones', () => {
    const level = { ...lit, stones: [{ x: 600, y: 485 }] }
    const guest = joinParty(fresh(level, 0), false, 1)
    const other = fresh({ ...room, enemies: [], chimes: [] }, 0)
    const shown = takeWorld(guest, { ...worldOf(other, 1), level: guest.level.name }, 0).value
    expect([shown.storms.length, shown.stones.length]).toStrictEqual([1, 1])
  })

  it('lets the host squash the creature under a guest, which a guest does not', () => {
    const world = { ...settled({ ...room, enemies: [] }), hunters: [hunter] }
    const at = { x: hunter.x + 8, y: 435 }
    expect([
      catchStomp(joinParty(world, true, 0), at, 300).hunters,
      catchStomp(joinParty(world, false, 1), at, 300).hunters.length,
    ]).toStrictEqual([[], 1])
  })
})
