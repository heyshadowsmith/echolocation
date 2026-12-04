import { succeeded } from '@/core/result'
import type { PartyMessage } from '@/core/messages'
import type { Link, LinkHandlers } from '@/ports/link'

interface End {
  id: string
  handlers: LinkHandlers | undefined
  peers: End[]
  sent: PartyMessage[]
}

const endOf = (id: string): End => ({ id, handlers: undefined, peers: [], sent: [] })

const linkOf = (end: End, host: End | undefined): Link => ({
  host: (code) => Promise.resolve(succeeded(code)),
  join: (code) => {
    if (host !== undefined) {
      end.peers = [host]
      host.peers = [...host.peers, end]
      end.handlers?.open(host.id)
      host.handlers?.open(end.id)
    }
    return Promise.resolve(succeeded(code))
  },
  listen: (handlers) => {
    end.handlers = handlers
  },
  send: (message, to) => {
    end.sent.push(message)
    const copy = structuredClone(message)
    end.peers.find((peer) => peer.id === to)?.handlers?.message(copy, end.id)
  },
  close: () => {
    for (const peer of end.peers) {
      peer.peers = peer.peers.filter((other) => other !== end)
      peer.handlers?.close(end.id)
    }
    end.peers = []
  },
})

export interface FakeRoom {
  host: Link
  hostEnd: End
  guest: (id: string) => readonly [Link, End]
}

export const createFakeRoom = (): FakeRoom => {
  const hostEnd = endOf('host')
  return {
    host: linkOf(hostEnd, undefined),
    hostEnd,
    guest: (id) => {
      const end = endOf(id)
      return [linkOf(end, hostEnd), end]
    },
  }
}
