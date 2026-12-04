import { describe, expect, it, vi } from 'vitest'
import type { PartyMessage } from '@/core/messages'
import { createPeerLink, type ConnectionLike, type PeerLike } from '../client'
import { promises } from '@/core/party.promises'
import { nameFrom } from '@/core/together'
import { parseMessage } from '../schema'

type Handler = (value: never) => void

const emitter = () => {
  const handlers = new Map<string, Handler[]>()
  return {
    on: (event: string, handler: Handler) => {
      handlers.set(event, [...(handlers.get(event) ?? []), handler])
    },
    emit: (event: string, value?: unknown) => {
      for (const handler of handlers.get(event) ?? []) handler(value as never)
    },
  }
}

const fakeConnection = (id = 'echolocation-ABCDE') => {
  const events = emitter()
  const sent: unknown[] = []
  const connection = {
    peer: id,
    open: false,
    on: events.on,
    send: (data: unknown) => {
      sent.push(data)
    },
    close: vi.fn<() => void>(),
  }
  return { connection: connection as ConnectionLike & typeof connection, events, sent }
}

const fakePeer = (connection: ConnectionLike) => {
  const events = emitter()
  const ids: (string | undefined)[] = []
  const peer: PeerLike = {
    on: events.on,
    connect: vi.fn<PeerLike['connect']>(() => connection),
    disconnected: false,
    reconnect: vi.fn<() => void>(),
    destroy: vi.fn<() => void>(),
  }
  return { peer, events, ids }
}

const pose: PartyMessage = {
  kind: 'pose',
  from: 1,
  pose: {
    x: 1,
    y: 2,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    cling: 0,
    aiming: false,
    aim: { x: 1, y: 0 },
    charging: false,
    charge: 0,
    alive: true,
    home: false,
  },
}

describe('the PeerJS link', () => {
  it('hosts a room under its code, takes each guest, and sends to one of them', async () => {
    const first = fakeConnection('bea')
    const second = fakeConnection('cy')
    const { peer, events } = fakePeer(first.connection)
    const ids: (string | undefined)[] = []
    const link = createPeerLink((id) => {
      ids.push(id)
      return peer
    })
    const opened: string[] = []
    const closed: string[] = []
    link.listen({
      message: vi.fn<(message: PartyMessage, peer: string) => void>(),
      open: (id) => {
        opened.push(id)
      },
      close: (id) => {
        closed.push(id)
      },
    })
    const hosting = link.host('ABCDE')
    events.emit('open', 'echolocation-ABCDE')
    events.emit('connection', first.connection)
    events.emit('connection', second.connection)
    first.connection.open = true
    second.connection.open = true
    first.events.emit('open')
    second.events.emit('open')
    link.send(pose, 'cy')
    second.events.emit('close')
    link.send(pose, 'cy')
    first.events.emit('close')
    expect([await hosting, ids, opened, closed, first.sent, second.sent]).toStrictEqual([
      { ok: true, value: 'ABCDE' },
      ['echolocation-ABCDE'],
      ['bea', 'cy'],
      ['cy', 'bea'],
      [],
      [pose],
    ])
  })

  it('joins a room, sends only while open, and passes on only valid messages', async () => {
    const { connection, events: connectionEvents, sent } = fakeConnection()
    const { peer, events } = fakePeer(connection)
    const link = createPeerLink(() => peer)
    const received: PartyMessage[] = []
    const senders: string[] = []
    const closed = vi.fn<() => void>()
    link.listen({
      message: (message, from) => {
        received.push(message)
        senders.push(from)
      },
      open: vi.fn<() => void>(),
      close: closed,
    })
    const joining = link.join('ABCDE')
    link.send(pose, 'echolocation-ABCDE')
    events.emit('open', 'guest')
    connection.open = true
    connectionEvents.emit('open')
    link.send(pose, 'echolocation-ABCDE')
    connectionEvents.emit('data', pose)
    connectionEvents.emit('data', { kind: 'pose', pose: { x: 'far' } })
    connectionEvents.emit('close')
    expect([await joining, sent, received, senders, closed.mock.calls.length]).toStrictEqual([
      { ok: true, value: 'ABCDE' },
      [pose],
      [pose],
      ['echolocation-ABCDE'],
      1,
    ])
  })

  it('opens at once for a connection that is open already', () => {
    const { connection } = fakeConnection()
    connection.open = true
    const { peer, events } = fakePeer(connection)
    const link = createPeerLink(() => peer)
    const opened = vi.fn<() => void>()
    link.listen({
      message: vi.fn<(message: PartyMessage, peer: string) => void>(),
      open: opened,
      close: vi.fn<() => void>(),
    })
    void link.host('ABCDE')
    events.emit('connection', connection)
    expect(opened.mock.calls).toHaveLength(1)
  })

  it('explains each error of the matchmaking server', async () => {
    const results = await Promise.all(
      ['unavailable-id', 'peer-unavailable', 'network', undefined].map((type) => {
        const { connection } = fakeConnection()
        const { peer, events } = fakePeer(connection)
        const joining = createPeerLink(() => peer, 20).join('ABCDE')
        events.emit('error', { type })
        return joining
      }),
    )
    expect(results).toStrictEqual([
      { ok: false, error: 'That room code is taken. Try again.' },
      { ok: false, error: 'No game is waiting with that code.' },
      { ok: false, error: 'The matchmaking server cannot be reached.' },
      { ok: false, error: 'The connection failed.' },
    ])
  })

  it('gives up when the partner cannot be reached in time', async () => {
    const { connection } = fakeConnection()
    const { peer } = fakePeer(connection)
    const joining = createPeerLink(() => peer, 5).join('ABCDE')
    expect(await joining).toStrictEqual({
      ok: false,
      error: 'Could not reach the host. Their network may block a direct connection.',
    })
  })

  it('dials the host again while no game waits with the code', async () => {
    vi.useFakeTimers()
    const { connection, events: connectionEvents } = fakeConnection()
    const { peer, events } = fakePeer(connection)
    const joining = createPeerLink(() => peer).join('ABCDE')
    events.emit('open', 'guest')
    events.emit('error', { type: 'peer-unavailable' })
    vi.advanceTimersByTime(2000)
    connectionEvents.emit('open')
    vi.useRealTimers()
    expect([
      await joining,
      (peer.connect as ReturnType<typeof vi.fn>).mock.calls.length,
    ]).toStrictEqual([{ ok: true, value: 'ABCDE' }, 2])
  })

  it('reconnects to the matchmaking server after a drop, and when the page shows again', () => {
    const { connection } = fakeConnection()
    const { peer, events } = fakePeer(connection)
    const link = createPeerLink(() => peer)
    void link.host('ABCDE')
    events.emit('open', 'echolocation-ABCDE')
    peer.disconnected = true
    events.emit('disconnected')
    document.dispatchEvent(new Event('visibilitychange'))
    link.close()
    document.dispatchEvent(new Event('visibilitychange'))
    events.emit('disconnected')
    expect(peer.reconnect).toHaveBeenCalledTimes(2)
  })

  it('reports a server that refuses a reconnect', async () => {
    const { connection } = fakeConnection()
    const { peer, events } = fakePeer(connection)
    peer.reconnect = () => {
      throw new Error('gone')
    }
    const hosting = createPeerLink(() => peer, 20).host('ABCDE')
    peer.disconnected = true
    events.emit('disconnected')
    expect(await hosting).toStrictEqual({
      ok: false,
      error: 'The matchmaking server cannot be reached.',
    })
  })

  it('closes the connection and the peer', async () => {
    const { connection } = fakeConnection()
    const { peer, events } = fakePeer(connection)
    const link = createPeerLink(() => peer)
    const joining = link.join('ABCDE')
    events.emit('open', 'guest')
    link.close()
    link.close()
    expect([
      connection.close.mock.calls.length,
      (peer.destroy as ReturnType<typeof vi.fn>).mock.calls.length,
      await Promise.race([joining, Promise.resolve('waiting')]),
    ]).toStrictEqual([1, 1, 'waiting'])
  })
})

describe('the message schema', () => {
  it('accepts each kind of message, and rejects a broken one', () => {
    const messages: unknown[] = [
      { kind: 'hello', version: 1, start: { seed: 4, depth: 1, mode: 'descent' } },
      { kind: 'hello', version: 1 },
      pose,
      {
        kind: 'sounds',
        from: 0,
        sounds: [{ x: 1, y: 2, verb: 'yell', surface: 'stone', intensity: 1 }],
      },
      {
        kind: 'throw',
        from: 2,
        pebble: { x: 1, y: 2, vx: 3, vy: 4, bounces: 0, age: 0, seed: true },
      },
      { kind: 'full' },
      { kind: 'roster', members: [{ seat: 0, name: 'Ada' }, { seat: 1 }] },
      {
        kind: 'world',
        world: {
          seq: 1,
          level: 'DEPTH 1',
          hunters: [],
          eyes: [],
          spiders: [],
          chimes: [],
          ledges: [{ state: 'whole', timer: 0 }],
          stones: [{ x: 1, y: 2, found: true, revealed: 0, since: 0 }],
          walls: [{ state: 'struck', timer: 0.2 }],
          storms: [{ x: 3, y: 4, state: 'lying', since: 0, revealed: 0 }],
          lit: 0,
        },
      },
      { kind: 'advance', depth: 2, won: false },
      { kind: 'sounds', from: 0, sounds: [{ x: Infinity }] },
      { ...pose, from: -1 },
      'hello',
    ]
    const good = messages.length - 3
    expect(messages.map((message) => parseMessage(message) !== undefined)).toStrictEqual([
      ...Array.from({ length: good }, () => true),
      false,
      false,
      false,
    ])
  })
})

describe('the longest name', () => {
  const longest = 'N'.repeat(promises.longestName)
  const tooLong = `${longest}N`
  const greets = (name: string) => parseMessage({ kind: 'hello', version: 4, name }) !== undefined

  it('is the longest name that the party contract keeps', () => {
    expect([nameFrom(longest).value, nameFrom(tooLong).value]).toStrictEqual([longest, undefined])
  })

  it('is the longest name that a greeting can carry to the other device', () => {
    expect([greets(longest), greets(tooLong)]).toStrictEqual([true, false])
  })
})
