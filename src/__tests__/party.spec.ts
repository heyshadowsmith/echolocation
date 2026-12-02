import { describe, expect, it } from 'vitest'
import { createFakeLinks } from '@/adapters/peerjs/fake'
import { fresh, run } from '@/core/__tests__/fixtures'
import { generateLevel } from '@/core/generator'
import type { Controls, LevelStart, PartyMessage } from '@/core/types'
import { createParty, type PartyEvents } from '@/game/party'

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
    partner: (state) => {
      log.push(`partner ${state}`)
    },
    refused: (reason) => {
      log.push(`refused ${reason}`)
    },
    fault: (message) => {
      log.push(`fault ${message}`)
    },
  }
}

const pair = () => {
  const [hostLink, guestLink, hostEnd, guestEnd] = createFakeLinks()
  const hostEvents = events()
  const guestEvents = events()
  const host = createParty(
    hostLink,
    { hosting: true, code: 'ABCDE', start, name: 'Ada' },
    hostEvents,
  )
  const guest = createParty(
    guestLink,
    { hosting: false, code: 'ABCDE', start: undefined, name: 'Bea' },
    guestEvents,
  )
  void guestLink.join('ABCDE')
  return { host, guest, hostEvents, guestEvents, hostEnd, guestEnd }
}

const step = (game: Parameters<typeof run>[0], controls: Controls, dt: number) =>
  run(game, controls, 1, dt)

const kinds = (sent: readonly PartyMessage[]) => sent.map((message) => message.kind)

describe('a party of two devices', () => {
  it('starts the guest in the level of the host, and lets the host play on', () => {
    const { hostEvents, guestEvents } = pair()
    expect([hostEvents.log, guestEvents.log]).toStrictEqual([
      ['partner here'],
      ['partner here', 'start 7'],
    ])
  })

  it('gives each device the name of the partner', () => {
    const { host, guest } = pair()
    expect([host.partnerName(), guest.partnerName()]).toStrictEqual(['Bea', 'Ada'])
  })

  it('starts a guest who joins later at the footing of the host', () => {
    const [hostLink, guestLink] = createFakeLinks()
    const host = createParty(
      hostLink,
      { hosting: true, code: 'ABCDE', start, name: undefined },
      events(),
    )
    const guest = createParty(
      guestLink,
      { hosting: false, code: 'ABCDE', start: undefined, name: undefined },
      events(),
    )
    const played = run(host.join(fresh(level, 0), undefined), idle, 90, 1 / 60)
    host.exchange(played, 0.01)
    void guestLink.join('ABCDE')
    const footing = played.party?.footing
    const joined = guest.join(fresh(level, 0), undefined)
    const spot = guest.spawnAt(level.spawn, joined.party?.partner)
    expect([footing === undefined, spot, guest.partnerName()]).toStrictEqual([
      false,
      footing,
      undefined,
    ])
  })

  it('sends the pose and the cavern from the host, and only the pose from the guest', () => {
    const { host, guest, hostEnd, guestEnd } = pair()
    const hostGame = host.join(fresh(level, 0), undefined)
    const guestGame = guest.join(fresh(level, 0), undefined)
    host.exchange(step(hostGame, idle, 0.05), 0.05)
    guest.exchange(step(guestGame, idle, 0.05), 0.05)
    expect([kinds(hostEnd.sent), kinds(guestEnd.sent)]).toStrictEqual([
      ['hello', 'pose', 'world'],
      ['hello', 'pose'],
    ])
  })

  it('lets the guest take the cavern of the host, and both meet the partner', () => {
    const { host, guest } = pair()
    const hostGame = host.exchange(host.join(fresh(level, 0), undefined), 0.05)
    const guestGame = guest.exchange(guest.join(fresh(level, 0), undefined), 0.05)
    const met = host.exchange(hostGame, 0.01)
    const shown = guest.exchange({ ...guestGame, hunters: [] }, 0.01)
    expect([met.party?.partner?.present, shown.hunters.length]).toStrictEqual([
      true,
      hostGame.hunters.length,
    ])
  })

  it('shares own sounds and a throw of the guest, and keeps the partner after a respawn', () => {
    const { host, guest, guestEnd } = pair()
    const guestGame = guest.join(fresh(level, 0), undefined)
    const clapped = step(step(guestGame, { ...idle, pulse: true }, 0.01), idle, 0.01)
    const thrown = step(
      { ...clapped, player: { ...clapped.player, cooldown: 0 } },
      { ...idle, pebble: true, aim: { x: 1, y: -1 } },
      0.01,
    )
    const released = step(thrown, idle, 0.01)
    guest.exchange(clapped, 0.01)
    guest.exchange(released, 0.05)
    const hostGame = host.exchange(host.join(fresh(level, 0), undefined), 0.01)
    const respawned = host.join(fresh(level, 1), hostGame)
    expect([
      kinds(guestEnd.sent).includes('sounds'),
      kinds(guestEnd.sent).includes('throw'),
      hostGame.pebbles.some((pebble) => pebble.partner === true),
      respawned.party?.partner?.present,
    ]).toStrictEqual([true, true, true, true])
  })

  it('passes on the next level, and notices a partner who leaves', () => {
    const { host, guest, guestEvents, hostEvents } = pair()
    host.advance(2, false)
    guest.close()
    expect([guestEvents.log.at(-1), hostEvents.log.at(-1)]).toStrictEqual([
      'advance 2 false',
      'partner lost',
    ])
  })

  it('refuses a partner of another version', () => {
    const [hostLink, guestLink] = createFakeLinks()
    const hostEvents = events()
    createParty(hostLink, { hosting: true, code: 'ABCDE', start, name: undefined }, hostEvents)
    guestLink.send({ kind: 'hello', version: 99 })
    expect(hostEvents.log.at(-1)).toMatch(/^refused/)
  })
})
