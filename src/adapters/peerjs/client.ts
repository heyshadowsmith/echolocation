import { Peer } from 'peerjs'
import { failed, succeeded, type Result } from '@/core/result'
import type { PartyMessage } from '@/core/types'
import type { Link, LinkHandlers } from '@/ports/link'
import { parseMessage } from './schema'

export interface ConnectionLike {
  open: boolean
  on: (event: 'open' | 'close' | 'data' | 'error', handler: (value: unknown) => void) => void
  send: (data: unknown) => void
  close: () => void
}

export interface PeerLike {
  on: (event: 'open' | 'connection' | 'error', handler: (value: never) => void) => void
  connect: (id: string, options: { reliable: boolean; serialization: 'json' }) => ConnectionLike
  destroy: () => void
}

export type MakePeer = (id: string | undefined) => PeerLike

export interface PeerServer {
  host: string
  port: number
  path: string
  secure: boolean
}

const prefix = 'echolocation-'
const defaultWait = 15_000

const reasons: Readonly<Record<string, string>> = {
  'unavailable-id': 'That room code is taken. Try again.',
  'peer-unavailable': 'No game is waiting with that code.',
  'browser-incompatible': 'This browser cannot play together.',
  network: 'The matchmaking server cannot be reached.',
  'server-error': 'The matchmaking server cannot be reached.',
  'socket-error': 'The matchmaking server cannot be reached.',
}

const reasonOf = (error: { type?: string }): string =>
  reasons[error.type ?? ''] ?? 'The connection failed.'

export const realPeer =
  (server: PeerServer | undefined): MakePeer =>
  (id) => {
    const args = server === undefined ? [id] : [id, server]
    const peer: unknown = Reflect.construct(
      Peer,
      id === undefined && server === undefined ? [] : args,
    )
    return peer as PeerLike
  }

interface LinkState {
  peer: PeerLike | undefined
  connection: ConnectionLike | undefined
  handlers: LinkHandlers | undefined
}

const wire = (state: LinkState, connection: ConnectionLike) => {
  state.connection = connection
  connection.on('data', (data) => {
    const message = parseMessage(data)
    if (message !== undefined) state.handlers?.message(message)
  })
  connection.on('open', () => state.handlers?.open())
  connection.on('close', () => state.handlers?.close())
  if (connection.open) state.handlers?.open()
}

type Settle = (resolve: (result: Result<string>) => void, peer: PeerLike) => void

const start = (state: LinkState, peer: PeerLike, settle: Settle, waitMs: number) =>
  new Promise<Result<string>>((resolve) => {
    state.peer = peer
    AbortSignal.timeout(waitMs).addEventListener('abort', () => {
      resolve(failed('Could not reach your partner. Their network may block a direct connection.'))
    })
    peer.on('error', (error: { type?: string }) => {
      resolve(failed(reasonOf(error)))
    })
    settle(resolve, peer)
  })

export const createPeerLink = (makePeer: MakePeer, waitMs = defaultWait): Link => {
  const state: LinkState = { peer: undefined, connection: undefined, handlers: undefined }
  return {
    host: (code) =>
      start(
        state,
        makePeer(prefix + code),
        (resolve, peer) => {
          peer.on('open', () => {
            resolve(succeeded(code))
          })
          peer.on('connection', (connection: ConnectionLike) => {
            if (state.connection === undefined) wire(state, connection)
            else connection.close()
          })
        },
        waitMs,
      ),
    join: (code) =>
      start(
        state,
        makePeer(undefined),
        (resolve, peer) => {
          peer.on('open', () => {
            const connection = peer.connect(prefix + code, {
              reliable: true,
              serialization: 'json',
            })
            connection.on('open', () => {
              resolve(succeeded(code))
            })
            wire(state, connection)
          })
        },
        waitMs,
      ),
    listen: (handlers) => {
      state.handlers = handlers
    },
    send: (message: PartyMessage) => {
      if (state.connection?.open === true) state.connection.send(message)
    },
    close: () => {
      state.connection?.close()
      state.peer?.destroy()
      state.connection = undefined
      state.peer = undefined
    },
  }
}
