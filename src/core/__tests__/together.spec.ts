import { describe, expect, it } from 'vitest'
import {
  catchPebble,
  followLevel,
  checkRoom,
  greets,
  hearPartner,
  joinParty,
  meetPartner,
  partnerBody,
  partnerTurn,
  poseOf,
  roomFrom,
  shareNow,
  soundsToShare,
  takeWorld,
  worldOf,
} from '../together'
import type { Game, GameEvent, PartnerPose, Pebble, Wall } from '../types'
import { fresh, idle, room, run, settled } from './fixtures'
import { level, wall } from './room-level'
import { hitWall } from '../secrets'

const dt = 1 / 60
const base = settled({ ...room, enemies: [] })
const host = joinParty(base, true)
const guest = joinParty(base, false)
const pose: PartnerPose = { ...poseOf(base), x: 300, y: 470 }
const faultsOf = (game: Game) =>
  game.events
    .filter(
      (event): event is Extract<GameEvent, { kind: 'violation' }> => event.kind === 'violation',
    )
    .map((event) => event.message.split(':', 1)[0])
const clap = { x: 300, y: 480, verb: 'clap', surface: 'stone', intensity: 1 } as const

describe('rooms', () => {
  it('makes a room code from five picks, and checks a typed code', () => {
    const code = roomFrom([0, 0.1, 0.5, 0.9, 0.99, 0.3])
    expect([
      code,
      checkRoom(code).value,
      checkRoom(' abcde ').value,
      checkRoom('ABCD1').value,
    ]).toStrictEqual(['ADS69', 'ADS69', 'ABCDE', undefined])
  })

  it('reports a code that is not text', () => {
    const odd = { trim: () => ({ toUpperCase: () => 5 }) } as unknown as string
    expect(checkRoom(odd).faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual([
      'check_room',
    ])
  })

  it('greets a partner of the same version only, and reports a broken version', () => {
    const seen = [greets(4).value, greets(3).value, greets(0).faults.length]
    expect(seen).toStrictEqual([true, false, 1])
  })
})

describe('roles', () => {
  it('lets the host run the cavern, and the guest only show it', () => {
    expect([host.party?.runsWorld, guest.party?.runsWorld]).toStrictEqual([true, false])
  })

  it('reports a broken role and keeps the request', () => {
    const odd = joinParty(base, 'yes' as unknown as boolean)
    expect([odd.party?.runsWorld, faultsOf(odd)]).toStrictEqual(['yes', ['split_roles']])
  })
})

describe('sharing', () => {
  it('shares when the time has come, and reports a broken time', () => {
    expect([
      shareNow('pose', 0.06).value,
      shareNow('world', 0.01).value,
      shareNow('pose', -1).faults.length,
    ]).toStrictEqual([undefined, 0.01, 1])
  })

  it('shares only the sounds that this device made', () => {
    const own = run(host, { ...idle, pulse: true }, 1)
    const tapped = run(own, idle, 1)
    const heard = hearPartner(host, [clap])
    expect([
      soundsToShare(tapped).value.map((sound) => sound.verb),
      soundsToShare(heard).value,
    ]).toStrictEqual([['tap'], []])
  })

  it('reports a sound whose origin is broken', () => {
    const event = { kind: 'sound', verb: 'tap', x: 0, y: 0, radius: 1, notes: [] } as const
    const odd = {
      ...host,
      events: [{ ...event, source: { ...clap, heard: 'x' } }],
    } as unknown as Game
    expect(soundsToShare(odd).faults).toHaveLength(1)
  })
})

describe('the partner', () => {
  it('paints ink and alerts creatures for a sound of the partner', () => {
    const heard = hearPartner(host, [clap])
    expect([heard.strokes.length > host.strokes.length, heard.waves.length]).toStrictEqual([
      true,
      host.waves.length + 1,
    ])
  })

  it('shows the partner when a wave touches them, and loses a silent partner', () => {
    const met = meetPartner(hearPartner(host, [clap]), pose)
    const later = (game: Game): Game => partnerTurn({ ...game, time: game.time + dt }, dt)
    const shown = later(later(met))
    const silent = Array.from({ length: 250 }).reduce<Game>((game) => later(game), met)
    expect([
      (shown.party?.partner?.revealed ?? 0) > 0,
      shown.party?.partner?.present,
      silent.party?.partner?.present,
    ]).toStrictEqual([true, true, false])
  })

  it('reports a broken silence', () => {
    const met = meetPartner(host, pose)
    const odd = {
      ...met,
      party: { ...met.party, partner: { ...met.party?.partner, silentFor: NaN } },
    } as Game
    expect(faultsOf(partnerTurn(odd, dt))).toStrictEqual(['hear_partner'])
  })

  it('lets the host catch a pebble of the guest, which the guest does not', () => {
    const pebble: Pebble = { x: 300, y: 400, vx: 0, vy: 0, bounces: 0, age: 0 }
    expect([
      catchPebble(host, pebble).pebbles.at(-1)?.partner,
      catchPebble(guest, pebble).pebbles.length,
    ]).toStrictEqual([true, 0])
  })
})

describe('snapshots', () => {
  it('gives the guest a newer snapshot, and leaves an old one', () => {
    const moved = { ...host, hunters: [], eyes: [], spiders: [] }
    const snapshot = worldOf(moved, 3)
    expect([
      takeWorld(guest, snapshot, 2).value.hunters,
      takeWorld(guest, snapshot, 3).value === guest,
      takeWorld(guest, { ...snapshot, level: 'ELSEWHERE' }, 2).value === guest,
      takeWorld(guest, { ...snapshot, seq: -1 }, 0).faults.length,
    ]).toStrictEqual([[], true, true, 1])
  })

  it('removes a fallen ledge from the floors of the guest, and brings it back', () => {
    const ledge = { x: 500, y: 300, w: 80, h: 20, mat: 'stone', crumble: true } as const
    const ledged = joinParty(settled({ ...room, platforms: [...room.platforms, ledge] }), false)
    const fallen = takeWorld(
      ledged,
      { ...worldOf(ledged, 1), ledges: [{ state: 'fallen', timer: 1 }] },
      0,
    )
    const whole = takeWorld(fallen.value, worldOf(ledged, 2), 1)
    expect([
      fallen.value.level.platforms.includes(ledge),
      whole.value.level.platforms.includes(ledge),
    ]).toStrictEqual([false, true])
  })
})

describe('a guest in a cavern with rooms', () => {
  const game = fresh(level, 0)
  const wallInk = { x1: wall.x, y1: wall.y, x2: wall.x, y2: wall.y + 9, mat: 'hollow' as const }
  const wallStroke = { ...wallInk, seed: 0, nx: -1, ny: 0 }
  const marks = (taken: Game) =>
    taken.events.map((event) => event.kind).filter((kind) => kind === 'struck' || kind === 'opened')

  it('takes the open walls and the found stones of the host', () => {
    const host = run(hitWall(game, 0), idle, 60)
    const guest = { ...joinParty(game, false), strokes: [{ ...wallStroke, born: 0, lasts: 9 }] }
    const taken = takeWorld(guest, worldOf(host, 1), 0).value
    expect([
      taken.level.platforms.includes(wall),
      taken.stones[0]?.found,
      marks(taken),
      taken.strokes,
    ]).toStrictEqual([false, true, ['opened'], []])
  })

  it('shows a wall that the host struck, and keeps it in the way', () => {
    const host = run(hitWall(game, 0), idle, 2)
    const guest = joinParty(game, false)
    const taken = takeWorld(guest, worldOf(host, 1), 0).value
    const seen = [taken.walls[0]?.state, taken.level.platforms.includes(wall), marks(taken)]
    expect(seen).toStrictEqual(['struck', true, ['struck']])
  })

  it('reports a wall in a snapshot that breaks the party contract', () => {
    const broken = { ...worldOf(game, 1), walls: [{ state: 'molten' as Wall['state'], timer: 0 }] }
    const taken = takeWorld(joinParty(game, false), broken, 0)
    expect(taken.faults.map((fault) => fault.split(':', 1)[0])).toContain('take_wall')
  })

  it('keeps its own stones when the host has another number of them', () => {
    const guest = joinParty(game, false)
    const taken = takeWorld(guest, { ...worldOf(game, 1), stones: [] }, 0).value
    expect(taken.stones).toStrictEqual(guest.stones)
  })
})

describe('the threshold', () => {
  const atExit = (game: Game): Game => ({ ...game, player: { ...game.player, x: 910, y: 470 } })

  it('waits at the threshold for a partner who is still playing', () => {
    const waiting = run(atExit(meetPartner(host, pose)), idle, 1)
    expect(waiting.status).toBe('home')
  })

  it('ends the level when the partner is home too, or gone', () => {
    const home = run(atExit(meetPartner(host, { ...pose, home: true })), idle, 1)
    const alone = run(atExit(host), idle, 1)
    expect([home.status, alone.status]).toStrictEqual(['escaped', 'escaped'])
  })

  it('keeps the cavern going while the host waits or is dead, and not after the level', () => {
    const waiting = run(atExit(meetPartner(host, pose)), idle, 1)
    const later = run(waiting, idle, 1)
    const dead = run({ ...meetPartner(host, pose), status: 'dead' }, idle, 1)
    const done = run({ ...host, status: 'escaped' }, idle, 1)
    expect([later.status, dead.status, done.statusTime]).toStrictEqual(['home', 'dead', dt])
  })

  it('reports a broken partner at the threshold', () => {
    const met = meetPartner(host, pose)
    const odd = {
      ...met,
      status: 'home' as const,
      party: {
        ...met.party,
        partner: { ...met.party?.partner, pose: { ...pose, home: 'x' } },
      },
    } as unknown as Game
    expect(faultsOf(partnerTurn(odd, dt))).toStrictEqual(['finish_level'])
  })

  it('lets the guest wait at the threshold while only fading its world', () => {
    const waiting = run(atExit(meetPartner(guest, pose)), idle, 1)
    expect([waiting.status, run(waiting, idle, 1).pending]).toStrictEqual(['home', []])
  })
})

describe('poses', () => {
  it('tells the partner if this wanderer is alive or home', () => {
    expect([
      poseOf({ ...base, status: 'dead' }).alive,
      poseOf({ ...base, status: 'home' }).home,
      poseOf({ ...base, status: 'escaped' }).home,
    ]).toStrictEqual([false, true, true])
  })
})

describe('drawing the partner', () => {
  it('gives the body of a partner who plays, and how much of them shows', () => {
    const met = meetPartner(host, pose)
    expect([
      partnerBody(met)?.body.x,
      partnerBody(met)?.shown,
      partnerBody(host),
      partnerBody(meetPartner(host, { ...pose, alive: false })),
      partnerBody(meetPartner(host, { ...pose, home: true })),
    ]).toStrictEqual([300, 0, undefined, undefined, undefined])
  })
})

describe('the partner in the cavern of the host', () => {
  it('cracks a crumbling ledge that the partner stands on', () => {
    const ledge = { x: 500, y: 300, w: 80, h: 20, mat: 'stone', crumble: true } as const
    const ledged = joinParty(settled({ ...room, platforms: [...room.platforms, ledge] }), true)
    const standing = { ...pose, x: 520, y: 270, grounded: true }
    const after = run(meetPartner(ledged, standing), idle, 1)
    const whileDead = run({ ...meetPartner(ledged, standing), status: 'dead' }, idle, 1)
    const states = [after.ledges[0]?.state, whileDead.ledges[0]?.state]
    expect(states).toStrictEqual(['cracking', 'cracking'])
  })

  it('leaves a ledge whole under a partner who is dead, home or gone', () => {
    const ledge = { x: 500, y: 300, w: 80, h: 20, mat: 'stone', crumble: true } as const
    const ledged = joinParty(settled({ ...room, platforms: [...room.platforms, ledge] }), true)
    const standing = { ...pose, x: 520, y: 270, grounded: true }
    const met = meetPartner(ledged, standing)
    const gone = {
      ...met,
      party: {
        hosting: true,
        runsWorld: true,
        partner: { pose: standing, revealed: 0, silentFor: 9, present: false },
      },
    }
    expect(
      [
        meetPartner(ledged, { ...standing, alive: false }),
        meetPartner(ledged, { ...standing, home: true }),
        gone,
      ].map((game) => run(game, idle, 1).ledges[0]?.state),
    ).toStrictEqual(['whole', 'whole', 'whole'])
  })

  it('does not send back the bounces of a pebble of the partner', () => {
    const pebble: Pebble = { x: 300, y: 495, vx: 0, vy: 400, bounces: 0, age: 0 }
    const bounced = run(catchPebble(host, pebble), idle, 1)
    const sounds = bounced.events.filter((event) => event.kind === 'sound')
    expect([sounds.length > 0, soundsToShare(bounced).value]).toStrictEqual([true, []])
  })

  it('meets no partner in a game for one player', () => {
    expect(meetPartner(base, pose).party).toBeUndefined()
  })
})

describe('following the partner', () => {
  it('follows to a deeper cavern, ends a Random cavern together, and never goes back', () => {
    expect([
      followLevel(2, 3, false).value,
      followLevel(4, 4, true).value,
      followLevel(3, 2, false).value,
      followLevel(0, 1, false).faults.length,
    ]).toStrictEqual([
      { depth: 3, won: false },
      { depth: 4, won: true },
      { depth: 3, won: false },
      1,
    ])
  })
})
