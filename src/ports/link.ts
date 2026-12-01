import type { InjectionKey } from 'vue'
import type { Result } from '@/core/result'
import type { PartyMessage } from '@/core/types'

export interface LinkHandlers {
  message: (message: PartyMessage) => void
  open: () => void
  close: () => void
}

export interface Link {
  host: (code: string) => Promise<Result<string>>
  join: (code: string) => Promise<Result<string>>
  listen: (handlers: LinkHandlers) => void
  send: (message: PartyMessage) => void
  close: () => void
}

export type MakeLink = () => Link

export const linkKey: InjectionKey<MakeLink> = Symbol('link')
