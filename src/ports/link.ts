import type { InjectionKey } from 'vue'
import type { Result } from '@/core/result'
import type { PartyMessage } from '@/core/messages'

export interface LinkHandlers {
  message: (message: PartyMessage, peer: string) => void
  open: (peer: string) => void
  close: (peer: string) => void
}

export interface Link {
  host: (code: string) => Promise<Result<string>>
  join: (code: string) => Promise<Result<string>>
  listen: (handlers: LinkHandlers) => void
  send: (message: PartyMessage, peer: string) => void
  close: () => void
}

export type MakeLink = () => Link

export const linkKey: InjectionKey<MakeLink> = Symbol('link')
