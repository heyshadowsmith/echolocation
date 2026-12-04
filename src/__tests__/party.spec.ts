import { describe, expect, it, vi } from 'vitest'
import { createFakeRoom } from '@/adapters/peerjs/fake'
import { fresh, run } from '@/core/__tests__/fixtures'
import { generateLevel } from '@/core/generator'
import { createHunter } from '@/core/hunters'
import type { Controls, LevelStart } from '@/core/types'
import type { PartyMessage } from '@/core/messages'
import type { Link } from '@/ports/link'
import { createParty, type Party, type PartyEvents } from '@/game/party'

const start: LevelStart = { seed: 7, depth: 1, mode: 'descent' }
const idle: Controls = {
  left: false,
  right: false,
  jump: false,
  pulse: false,
  pebble: false,
  aim: null,
}
const level = generateLevel(start.seed, start.depth)

const events = (): PartyEvents & { log: string[] } => {
  const log: string[] = []
  return {
    log,
    start: (level) => {
      log.push(`start ${String(level.seed)}`)
    },
    advance: (depth, won) => {
      log.push(`advance ${String(depth)} ${String(won)}`)
    },
    members: () => {
      log.push('members')
    },
    refused: (reason) => {
      log.push(`refused ${reason}`)
    },
    fault: (message) => {
      log.push(`fault ${message}`)
    },
  }
}

const guestOf = (link: Link, name: string | undefined) => {
  const log = events()
  const party = createParty(link, { hosting: false, code: 'ABCDE', start: undefined, name }, log)
  return { party, log }
}

const roomOf = (names: readonly string[]) => {
  const fake = createFakeRoom()
  const hostLog = events()
  const host = createParty(fake.host, { hosting: true, code: 'ABCDE', start, name: 'Ada' }, hostLog)
  const guests = names.map((name) => {
    const [link, end] = fake.guest(name)
    const guest = guestOf(link, name)
    void link.join('ABCDE')
    return { ...guest, link, end }
  })
  return { host, hostLog, hostEnd: fake.hostEnd, guests, fake }
}

const step = (game: Parameters<typeof run>[0], controls: Controls, dt: number) =>
  run(game, controls, 1, dt)

const kinds = (sent: readonly PartyMessage[]) => sent.map((message) => message.kind)
const seats = (party: Party) => party.roster().map((member) => [member.seat, member.name ?? ''])

describe('a party of up to four devices', () => {
  it('seats each guest, and starts it in the level of the host', () => {
    const { host, guests } = roomOf(['Bea', 'Cy', 'Di'])
    expect([
      seats(host),
      guests.map((guest) => guest.party.seat()),
      guests.map((guest) => guest.log.log.includes('start 7')),
    ]).toStrictEqual([
      [
        [0, 'Ada'],
        [1, 'Bea'],
        [2, 'Cy'],
        [3, 'Di'],
      ],
      [1, 2, 3],
      [true, true, true],
    ])
  })

  it('gives each guest the names of all the players', () => {
    const { guests } = roomOf(['Bea', 'Cy'])
    const first = guests[0]?.party
    expect([first && seats(first), first?.roster().find((item) => item.you)?.seat]).toStrictEqual([
      [
        [0, 'Ada'],
        [1, 'Bea'],
        [2, 'Cy'],
      ],
      1,
    ])
  })

  it('turns a fifth player away from a full room', () => {
    const { guests } = roomOf(['Bea', 'Cy', 'Di', 'Ed'])
    expect(guests.map((guest) => guest.log.log.at(-1))).toStrictEqual([
      'members',
      'members',
      'members',
      'refused This room is full.',
    ])
  })

  it('starts a guest who joins later beside the host', () => {
    const fake = createFakeRoom()
    const host = createParty(
      fake.host,
      { hosting: true, code: 'ABCDE', start, name: undefined },
      events(),
    )
    const played = run(host.join(fresh(level, 0), undefined), idle, 90, 1 / 60)
    host.exchange(played, 0.01)
    const [link] = fake.guest('Bea')
    const guest = guestOf(link, undefined).party
    void link.join('ABCDE')
    const joined = guest.join(fresh(level, 0), undefined)
    const spot = guest.spawnAt(level.spawn, level.exit, joined.party?.partners ?? [])
    expect([played.footing === undefined, spot]).toStrictEqual([false, played.footing])
  })

  it('sends the pose and the cavern from the host, and only the pose from a guest', () => {
    const { host, guests, hostEnd } = roomOf(['Bea'])
    const guest = guests[0]
    host.exchange(step(host.join(fresh(level, 0), undefined), idle, 0.05), 0.05)
    guest?.party.exchange(step(guest.party.join(fresh(level, 0), undefined), idle, 0.05), 0.05)
    expect([kinds(hostEnd.sent), kinds(guest?.end.sent ?? [])]).toStrictEqual([
      ['hello', 'roster', 'roster', 'pose', 'world'],
      ['hello', 'pose'],
    ])
  })

  it('passes the pose of a guest on to the other guests, under the seat of that guest', () => {
    const { host, guests } = roomOf(['Bea', 'Cy'])
    const [bea, cy] = guests
    host.exchange(host.join(fresh(level, 0), undefined), 0.05)
    bea?.party.exchange(bea.party.join(fresh(level, 0), undefined), 0.05)
    const met = host.exchange(host.join(fresh(level, 0), undefined), 0.01)
    const seen = cy?.party.exchange(cy.party.join(fresh(level, 0), undefined), 0.01)
    expect([
      met.party?.partners.map((partner) => partner.seat),
      seen?.party?.partners.map((partner) => partner.seat),
      cy?.party.roster().map((member) => member.state),
    ]).toStrictEqual([[1], [0, 1], ['here', 'here', 'here']])
  })

  it('lets the guest take the cavern of the host', () => {
    const { host, guests } = roomOf(['Bea'])
    const guest = guests[0]?.party
    const hostGame = host.exchange(host.join(fresh(level, 0), undefined), 0.05)
    const guestGame = guest?.join(fresh(level, 0), undefined) ?? hostGame
    const shown = guest?.exchange({ ...guestGame, hunters: [] }, 0.01)
    expect(shown?.hunters.length).toBe(hostGame.hunters.length)
  })

  it('shares own sounds and a throw of a guest, and keeps the partners after a respawn', () => {
    const { host, guests } = roomOf(['Bea'])
    const guest = guests[0]
    const guestGame = guest?.party.join(fresh(level, 0), undefined) ?? fresh(level, 0)
    const yelled = step(step(guestGame, { ...idle, pulse: true }, 0.01), idle, 0.01)
    const thrown = step(
      { ...yelled, player: { ...yelled.player, cooldown: 0 } },
      { ...idle, pebble: true, aim: { x: 1, y: -1 } },
      0.01,
    )
    const released = step(thrown, idle, 0.01)
    guest?.party.exchange(yelled, 0.01)
    guest?.party.exchange(released, 0.05)
    const hostGame = host.exchange(host.join(fresh(level, 0), undefined), 0.01)
    const respawned = host.join(fresh(level, 1), hostGame)
    expect([
      kinds(guest?.end.sent ?? []).includes('sounds'),
      kinds(guest?.end.sent ?? []).includes('throw'),
      hostGame.pebbles.some((pebble) => pebble.partner === true),
      hostGame.events.some((event) => event.kind === 'sound' && event.source.from === 1),
      respawned.party?.partners[0]?.present,
    ]).toStrictEqual([true, true, true, true, true])
  })

  it('lets the host squash a creature that a guest stomps', () => {
    const { host, guests, hostEnd } = roomOf(['Bea'])
    const guest = guests[0]
    const hunter = createHunter({ x: 300, y: 460, minX: 240, maxX: 400 })
    const hostGame = { ...host.join(fresh(level, 0), undefined), hunters: [hunter] }
    const guestGame = guest?.party.join(fresh(level, 0), undefined) ?? hostGame
    const stomp = { kind: 'stomp' as const, x: hunter.x + 8, y: hunter.y - 25, fall: 300 }
    guest?.party.exchange({ ...guestGame, events: [stomp] }, 0.01)
    const after = host.exchange(hostGame, 0.01)
    expect([
      kinds(guest?.end.sent ?? []).includes('stomp'),
      kinds(hostEnd.sent).includes('stomp'),
      after.hunters.length,
    ]).toStrictEqual([true, false, 0])
  })

  it('passes on the next level from a guest to all', () => {
    const { hostLog, guests } = roomOf(['Bea', 'Cy'])
    guests[0]?.party.advance(2, false)
    expect([hostLog.log.at(-1), guests[1]?.log.log.at(-1)]).toStrictEqual([
      'advance 2 false',
      'advance 2 false',
    ])
  })

  it('lets the others play on when a guest leaves', () => {
    const { host, guests } = roomOf(['Bea', 'Cy'])
    guests[0]?.party.close()
    const cy = guests[1]?.party
    expect([seats(host), cy && seats(cy)]).toStrictEqual([
      [
        [0, 'Ada'],
        [2, 'Cy'],
      ],
      [
        [0, 'Ada'],
        [2, 'Cy'],
      ],
    ])
  })

  it('ends the room for each guest when the host leaves', () => {
    const { host, guests } = roomOf(['Bea', 'Cy'])
    host.close()
    expect(guests.map((guest) => guest.log.log.at(-1))).toStrictEqual([
      'refused The host left, so the room has ended.',
      'refused The host left, so the room has ended.',
    ])
  })

  it('lets a guest wait for a host who goes silent', () => {
    const { host, guests } = roomOf(['Bea'])
    host.exchange(host.join(fresh(level, 0), undefined), 0.05)
    const bea = guests[0]
    const joined = bea?.party.join(fresh(level, 0), undefined) ?? fresh(level, 0)
    const heard = bea?.party.exchange(joined, 0.01) ?? joined
    bea?.party.exchange(run(heard, idle, 300), 0.01)
    expect([bea?.log.log.at(-1), bea?.party.roster()[0]?.state]).toStrictEqual(['members', 'lost'])
  })

  it('refuses a host of another version, and ignores a guest of another version', () => {
    const fake = createFakeRoom()
    const hostLog = events()
    createParty(fake.host, { hosting: true, code: 'ABCDE', start, name: undefined }, hostLog)
    const [link] = fake.guest('Bea')
    const guest = guestOf(link, undefined)
    void link.join('ABCDE')
    fake.hostEnd.handlers?.message({ kind: 'hello', version: 99 }, 'Bea')
    link.send({ kind: 'hello', version: 99 }, 'host')
    const odd = createFakeRoom()
    const [oddLink] = odd.guest('Cy')
    const cy = guestOf(oddLink, undefined)
    const quiet = vi.fn<() => void>()
    odd.host.listen({ message: quiet, open: quiet, close: quiet })
    void oddLink.join('ABCDE')
    odd.host.send({ kind: 'hello', version: 99, seat: 1, start }, 'Cy')
    expect([
      guest.log.log.at(-1),
      hostLog.log.includes('refused'),
      cy.log.log.at(-1),
    ]).toStrictEqual([
      'members',
      false,
      'refused The host has another version of the game. Each of you needs to reload it.',
    ])
  })
})
