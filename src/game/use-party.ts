import { inject, ref, shallowRef, type Ref, type ShallowRef } from 'vue'
import { checkRoom, roomFrom } from '@/core/together'
import type { LevelStart } from '@/core/types'
import { linkKey, type MakeLink } from '@/ports/link'
import { createParty, type PartnerState, type Party } from './party'
import { freshSeed } from './seed'
import type { Session } from './session'

export type RoomState = 'idle' | 'hosting' | 'joining' | 'playing'

export interface PartyRoom {
  room: Ref<string | undefined>
  state: Ref<RoomState>
  partner: Ref<PartnerState>
  error: Ref<string | undefined>
  hostRoom: () => void
  joinRoom: (code: string) => void
  leave: () => void
}

const picks = (): readonly number[] =>
  Array.from(crypto.getRandomValues(new Uint32Array(8)), (value) => value / 4_294_967_296)

interface Room {
  session: ShallowRef<Session | undefined>
  started: () => void
  room: Ref<string | undefined>
  state: Ref<RoomState>
  partner: Ref<PartnerState>
  error: Ref<string | undefined>
  current: ShallowRef<Party | undefined>
}

const leaveRoom = (room: Room) => {
  room.current.value?.close()
  room.current.value = undefined
  room.session.value?.leave()
  room.state.value = 'idle'
  room.room.value = undefined
}

const failRoom = (room: Room) => (reason: string) => {
  leaveRoom(room)
  room.error.value = reason
}

const openRoom = (
  room: Room,
  makeLink: MakeLink,
  setup: { code: string; hosting: boolean; start: LevelStart | undefined },
) => {
  leaveRoom(room)
  room.error.value = undefined
  const link = makeLink()
  const party = createParty(link, setup, {
    start: (level) => {
      room.state.value = 'playing'
      room.session.value?.together(party, level)
      room.started()
    },
    advance: (depth, won) => {
      room.session.value?.follow(depth, won)
    },
    partner: (next) => {
      room.partner.value = next
    },
    refused: failRoom(room),
    fault: (message) => {
      console.error(message)
    },
  })
  room.current.value = party
  room.room.value = setup.code
  room.partner.value = 'waiting'
  room.state.value = setup.hosting ? 'hosting' : 'joining'
  void (setup.hosting ? link.host(setup.code) : link.join(setup.code)).then((result) => {
    if (!result.ok && room.current.value === party) failRoom(room)(result.error)
  })
}

export const usePartyRoom = (
  session: ShallowRef<Session | undefined>,
  started: () => void,
): PartyRoom => {
  const makeLink = inject(linkKey)
  const room: Room = {
    session,
    started,
    room: ref<string>(),
    state: ref<RoomState>('idle'),
    partner: ref<PartnerState>('waiting'),
    error: ref<string>(),
    current: shallowRef<Party>(),
  }
  const open = (setup: { code: string; hosting: boolean; start: LevelStart | undefined }) => {
    if (makeLink === undefined) room.error.value = 'Playing together is not available here.'
    else openRoom(room, makeLink, setup)
  }
  return {
    room: room.room,
    state: room.state,
    partner: room.partner,
    error: room.error,
    hostRoom: () => {
      const start: LevelStart = { seed: freshSeed(), depth: 1, mode: 'descent' }
      open({ code: roomFrom(picks()), hosting: true, start })
    },
    joinRoom: (typed) => {
      const code = checkRoom(typed)
      for (const fault of code.faults) console.error(fault)
      if (code.value === undefined) {
        room.error.value = 'A room code has 5 letters and digits, for example K7MPQ.'
        return
      }
      open({ code: code.value, hosting: false, start: undefined })
    },
    leave: () => {
      leaveRoom(room)
    },
  }
}
