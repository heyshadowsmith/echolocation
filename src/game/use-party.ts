import { inject, ref, shallowRef, type Ref, type ShallowRef } from 'vue'
import { checkRoom, nameFrom, roomFrom } from '@/core/together'
import type { LevelStart } from '@/core/types'
import { linkKey, type MakeLink } from '@/ports/link'
import { createParty, type Party, type Seat } from './party'
import { freshSeed } from './seed'
import type { Session } from './session'

export type RoomState = 'idle' | 'joining' | 'playing'

export interface PartyRoom {
  room: Ref<string | undefined>
  state: Ref<RoomState>
  members: Ref<readonly Seat[]>
  error: Ref<string | undefined>
  name: Ref<string>
  hostRoom: (name: string) => void
  joinRoom: (code: string, name: string) => void
  leave: () => void
}

const nameKey = 'echolocation-name'

const savedName = (): string => {
  try {
    return localStorage.getItem(nameKey) ?? ''
  } catch {
    return ''
  }
}

const keepName = (typed: string): string | undefined => {
  const checked = nameFrom(typed)
  for (const fault of checked.faults) console.error(fault)
  try {
    localStorage.setItem(nameKey, checked.value ?? '')
  } catch {
    return checked.value
  }
  return checked.value
}

interface Setup {
  code: string
  hosting: boolean
  start: LevelStart | undefined
  name: string | undefined
}

const picks = (): readonly number[] =>
  Array.from(crypto.getRandomValues(new Uint32Array(8)), (value) => value / 4_294_967_296)

interface Room {
  session: ShallowRef<Session | undefined>
  started: () => void
  room: Ref<string | undefined>
  state: Ref<RoomState>
  members: Ref<readonly Seat[]>
  error: Ref<string | undefined>
  current: ShallowRef<Party | undefined>
}

const leaveRoom = (room: Room) => {
  room.current.value?.close()
  room.current.value = undefined
  room.session.value?.leave()
  room.state.value = 'idle'
  room.room.value = undefined
  room.members.value = []
}

const failRoom = (room: Room) => (reason: string) => {
  leaveRoom(room)
  room.error.value = reason
}

const openRoom = (room: Room, makeLink: MakeLink, setup: Setup) => {
  leaveRoom(room)
  room.error.value = undefined
  const link = makeLink()
  const party = createParty(link, setup, {
    start: (level, host) => {
      room.state.value = 'playing'
      room.session.value?.together(party, level, host)
      room.started()
    },
    advance: (depth, won) => {
      room.session.value?.follow(depth, won)
    },
    members: () => {
      room.members.value = party.roster()
    },
    refused: failRoom(room),
    fault: (message) => {
      console.error(message)
    },
  })
  room.current.value = party
  room.room.value = setup.code
  room.members.value = party.roster()
  room.state.value = setup.hosting ? 'playing' : 'joining'
  if (setup.hosting && setup.start !== undefined) {
    room.session.value?.together(party, setup.start)
    room.started()
  }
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
    members: ref<readonly Seat[]>([]),
    error: ref<string>(),
    current: shallowRef<Party>(),
  }
  const name = ref(savedName())
  addEventListener('pagehide', (event) => {
    if (!event.persisted) room.current.value?.close()
  })
  const open = (setup: Setup) => {
    if (makeLink === undefined) room.error.value = 'Playing together is not available here.'
    else openRoom(room, makeLink, setup)
  }
  return {
    room: room.room,
    state: room.state,
    members: room.members,
    error: room.error,
    name,
    hostRoom: (typed) => {
      name.value = typed
      const start: LevelStart = { seed: freshSeed(), depth: 1, mode: 'descent' }
      open({ code: roomFrom(picks()), hosting: true, start, name: keepName(typed) })
    },
    joinRoom: (typed, player) => {
      name.value = player
      const code = checkRoom(typed)
      for (const fault of code.faults) console.error(fault)
      if (code.value === undefined) {
        room.error.value = 'A room code has 5 letters and digits, for example K7MPQ.'
        return
      }
      open({ code: code.value, hosting: false, start: undefined, name: keepName(player) })
    },
    leave: () => {
      leaveRoom(room)
    },
  }
}
