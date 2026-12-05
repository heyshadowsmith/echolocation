import { greets, nameFrom, poseOf, protocolVersion, roomEnds, seatGuest } from '@/core/together'
import type { Game, LevelStart, PartnerPose } from '@/core/types'
import type { Member, PartyMessage } from '@/core/messages'
import type { Link } from '@/ports/link'

export interface PartyEvents {
  start: (start: LevelStart, host: PartnerPose | undefined) => void
  advance: (depth: number, won: boolean) => void
  members: () => void
  refused: (reason: string) => void
  fault: (message: string) => void
}

export interface Meeting {
  hosting: boolean
  start: LevelStart | undefined
  name: string | undefined
  seat: number | undefined
  host: PartnerPose | undefined
  latest: Game | undefined
  peers: Map<string, number>
  members: readonly Member[]
  events: PartyEvents
}

export const report = (events: PartyEvents, faults: readonly string[]) => {
  for (const fault of faults) events.fault(fault)
}

export const meetingOf = (
  setup: Pick<Meeting, 'hosting' | 'start' | 'name'>,
  events: PartyEvents,
): Meeting => {
  const own = setup.name === undefined ? {} : { name: setup.name }
  return {
    ...setup,
    seat: setup.hosting ? 0 : undefined,
    host: undefined,
    latest: undefined,
    peers: new Map(),
    members: setup.hosting ? [{ seat: 0, ...own }] : [],
    events,
  }
}

export const broadcast = (link: Link, meeting: Meeting, message: PartyMessage, except?: string) => {
  for (const peer of meeting.peers.keys()) if (peer !== except) link.send(message, peer)
}

const named = (name: string | undefined, events: PartyEvents): Pick<Member, 'name'> => {
  const checked = nameFrom(name ?? '')
  report(events, checked.faults)
  return checked.value === undefined ? {} : { name: checked.value }
}

const rename = (link: Link, meeting: Meeting, member: Member) => {
  meeting.members = [...meeting.members.filter((item) => item.seat !== member.seat), member].sort(
    (a, b) => a.seat - b.seat,
  )
  broadcast(link, meeting, { kind: 'roster', members: meeting.members })
}

const ownName = (meeting: Meeting): Pick<Member, 'name'> =>
  meeting.name === undefined ? {} : { name: meeting.name }

const helloTo = (meeting: Meeting, seat: number): PartyMessage => {
  const name = ownName(meeting)
  const pose = meeting.latest === undefined ? {} : { pose: poseOf(meeting.latest) }
  const start = meeting.start === undefined ? {} : { start: meeting.start }
  return { kind: 'hello', version: protocolVersion, seat, ...start, ...pose, ...name }
}

const seat = (link: Link, meeting: Meeting, peer: string, events: PartyEvents) => {
  if (meeting.peers.has(peer)) return
  const seated = seatGuest(meeting.members.map((member) => member.seat))
  report(events, seated.faults)
  if (seated.value === undefined) {
    link.send({ kind: 'full' }, peer)
    return
  }
  link.send(helloTo(meeting, seated.value), peer)
  meeting.peers.set(peer, seated.value)
  rename(link, meeting, { seat: seated.value })
  events.members()
}

type Hello = Extract<PartyMessage, { kind: 'hello' }>

const welcomed = (message: Hello, events: PartyEvents): boolean => {
  const welcome = greets(message.version)
  report(events, welcome.faults)
  return welcome.value
}

const greetHost = (message: Hello, meeting: Meeting, peer: string, events: PartyEvents) => {
  if (!welcomed(message, events)) {
    events.refused('The host has another version of the game. Each of you needs to reload it.')
    return
  }
  if (message.seat === undefined || message.start === undefined) return
  meeting.seat = message.seat
  meeting.peers.set(peer, 0)
  meeting.host = message.pose
  meeting.members = [{ seat: 0, ...named(message.name, events) }]
  events.members()
  events.start(message.start, message.pose)
}

const greetGuest = (link: Link, meeting: Meeting, message: Hello, peer: string) => {
  const guest = meeting.peers.get(peer)
  if (guest === undefined) return
  const events = meeting.events
  rename(link, meeting, { seat: guest, ...named(message.name, events) })
  events.members()
}

export interface Greeter {
  open: (peer: string) => void
  hello: (message: Hello, peer: string) => void
  close: (peer: string) => void
}

export const greeterOf = (link: Link, meeting: Meeting, events: PartyEvents): Greeter => ({
  open: (peer) => {
    if (meeting.hosting) seat(link, meeting, peer, events)
    else link.send({ kind: 'hello', version: protocolVersion, ...ownName(meeting) }, peer)
  },
  hello: (message, peer) => {
    if (!meeting.hosting) greetHost(message, meeting, peer, events)
    else if (welcomed(message, events)) {
      seat(link, meeting, peer, events)
      greetGuest(link, meeting, message, peer)
    }
  },
  close: (peer) => {
    const left = meeting.peers.get(peer)
    if (left === undefined) return
    meeting.peers.delete(peer)
    const ends = roomEnds(meeting.hosting)
    report(events, ends.faults)
    if (ends.value) {
      events.refused('The host left, so the room has ended.')
      return
    }
    meeting.members = meeting.members.filter((member) => member.seat !== left)
    broadcast(link, meeting, { kind: 'roster', members: meeting.members })
    events.members()
  },
})
