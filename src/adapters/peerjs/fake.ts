import { succeeded } from '@/core/result'
import type { PartyMessage } from '@/core/types'
import type { Link, LinkHandlers } from '@/ports/link'

interface End {
  handlers: LinkHandlers | undefined
  other: End | undefined
  sent: PartyMessage[]
}

const linkOf = (end: End): Link => ({
  host: (code) => Promise.resolve(succeeded(code)),
  join: (code) => {
    end.handlers?.open()
    end.other?.handlers?.open()
    return Promise.resolve(succeeded(code))
  },
  listen: (handlers) => {
    end.handlers = handlers
  },
  send: (message) => {
    end.sent.push(message)
    const copy = structuredClone(message)
    end.other?.handlers?.message(copy)
  },
  close: () => {
    end.other?.handlers?.close()
  },
})

export const createFakeLinks = (): readonly [Link, Link, End, End] => {
  const host: End = { handlers: undefined, other: undefined, sent: [] }
  const guest: End = { handlers: undefined, other: host, sent: [] }
  host.other = guest
  return [linkOf(host), linkOf(guest), host, guest]
}
