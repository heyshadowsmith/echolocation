import {
  catchPebble,
  catchStomp,
  hearPartner,
  joinParty,
  keepPartners,
  meetPartner,
  placeWanderer,
  poseOf,
  shareNow,
  soundsToShare,
  takeWorld,
  worldOf,
} from '@/core/together'
import type { Box, Game, Level, LevelStart, Partner, Point } from '@/core/types'
import type { Member, PartyMessage } from '@/core/messages'
import type { Link } from '@/ports/link'
import {
  broadcast,
  greeterOf,
  meetingOf,
  report,
  type Greeter,
  type Meeting,
  type PartyEvents,
} from './meeting'

type Placed = Pick<Partner, 'pose' | 'present'>

export type { PartyEvents } from './meeting'

type PartnerState = 'waiting' | 'here' | 'lost'

export interface Seat extends Member {
  you: boolean
  state: PartnerState
}

export interface Party {
  hosting: boolean
  code: string
  seat: () => number | undefined
  roster: () => readonly Seat[]
  join: (game: Game, before: Game | undefined) => Game
  spawnAt: (start: Point, exit: Box, partners: readonly Placed[], own?: Point) => Point
  exchange: (game: Game, dt: number) => Game
  advance: (depth: number, won: boolean) => void
  close: () => void
}

interface Clock {
  pose: number
  world: number
  seq: number
  last: number
  shown: string
}

const stateOf = (game: Game | undefined, seat: number): PartnerState => {
  const partner = game?.party?.partners.find((item) => item.seat === seat)
  if (partner === undefined) return 'waiting'
  return partner.present ? 'here' : 'lost'
}

const rosterOf = (meeting: Meeting): readonly Seat[] =>
  meeting.members.map((member) => ({
    ...member,
    you: member.seat === meeting.seat,
    state: member.seat === meeting.seat ? 'here' : stateOf(meeting.latest, member.seat),
  }))

const watch = (meeting: Meeting, clock: Clock) => {
  const shown = JSON.stringify(rosterOf(meeting))
  if (shown !== clock.shown) meeting.events.members()
  clock.shown = shown
}

type Shared = Extract<PartyMessage, { kind: 'pose' | 'sounds' | 'throw' | 'stomp' | 'world' }>

const apply = (game: Game, message: Shared, clock: Clock, events: PartyEvents): Game => {
  switch (message.kind) {
    case 'pose': {
      return meetPartner(game, message.from, message.pose)
    }
    case 'sounds': {
      return hearPartner(game, message.from, message.sounds)
    }
    case 'throw': {
      return catchPebble(game, message.pebble)
    }
    case 'stomp': {
      return catchStomp(game, message, message.fall)
    }
    case 'world': {
      if (game.party?.runsWorld !== false) return game
      const taken = takeWorld(game, message.world, clock.last)
      report(events, taken.faults)
      clock.last = Math.max(clock.last, taken.value === game ? clock.last : message.world.seq)
      return taken.value
    }
  }
}

const due = (kind: 'pose' | 'world', since: number, events: PartyEvents): number | undefined => {
  const shared = shareNow(kind, since)
  report(events, shared.faults)
  return shared.value
}

interface Wire {
  link: Link
  clock: Clock
  meeting: Meeting
}

const shareWorld = ({ link, clock, meeting }: Wire, game: Game, dt: number) => {
  const world = due('world', clock.world + dt, meeting.events)
  clock.world = world ?? 0
  clock.seq += world === undefined ? 1 : 0
  if (world === undefined)
    broadcast(link, meeting, { kind: 'world', world: worldOf(game, clock.seq) })
}

const send = (wire: Wire, game: Game, dt: number) => {
  const { link, clock, meeting } = wire
  const from = meeting.seat
  if (from === undefined) return
  const pose = due('pose', clock.pose + dt, meeting.events)
  clock.pose = pose ?? 0
  if (pose === undefined) broadcast(link, meeting, { kind: 'pose', from, pose: poseOf(game) })
  if (game.party?.runsWorld === true) shareWorld(wire, game, dt)
  const sounds = soundsToShare(game)
  report(meeting.events, sounds.faults)
  if (sounds.value.length > 0)
    broadcast(link, meeting, { kind: 'sounds', from, sounds: sounds.value })
  const thrown = game.events.some((event) => event.kind === 'throw')
  const pebble = game.pebbles.filter((item) => item.partner !== true).at(-1)
  if (game.party?.runsWorld === false && thrown && pebble !== undefined) {
    broadcast(link, meeting, { kind: 'throw', from, pebble })
  }
  const stomp = game.events.find((event) => event.kind === 'stomp')
  if (game.party?.runsWorld === false && stomp?.kind === 'stomp') {
    broadcast(link, meeting, { kind: 'stomp', from, x: stomp.x, y: stomp.y, fall: stomp.fall })
  }
}

const relay = (link: Link, meeting: Meeting, message: Shared, peer: string): Shared | undefined => {
  if (!meeting.hosting) return message
  const from = meeting.peers.get(peer)
  if (from === undefined || message.kind === 'world') return undefined
  const owned = { ...message, from }
  if (owned.kind !== 'throw' && owned.kind !== 'stomp') broadcast(link, meeting, owned, peer)
  return owned
}

const listenTo = (link: Link, meeting: Meeting, greeter: Greeter, inbox: Shared[]) => {
  link.listen({
    open: greeter.open,
    close: greeter.close,
    message: (message, peer) => {
      switch (message.kind) {
        case 'hello': {
          greeter.hello(message, peer)
          break
        }
        case 'full': {
          meeting.events.refused('This room is full.')
          break
        }
        case 'roster': {
          if (!meeting.hosting) meeting.members = message.members
          meeting.events.members()
          break
        }
        case 'advance': {
          if (meeting.hosting) broadcast(link, meeting, message, peer)
          meeting.events.advance(message.depth, message.won)
          break
        }
        default: {
          const owned = relay(link, meeting, message, peer)
          if (owned !== undefined) inbox.push(owned)
        }
      }
    },
  })
}

const joinWith = (meeting: Meeting, game: Game, before: Game | undefined): Game => {
  const joined = joinParty(game, meeting.hosting, meeting.seat ?? 0)
  const partners = before?.party?.partners ?? []
  const { host } = meeting
  meeting.host = undefined
  if (partners.length === 0) return host === undefined ? joined : meetPartner(joined, 0, host)
  return joined.party === undefined ? joined : { ...joined, party: { ...joined.party, partners } }
}

export const createParty = (
  link: Link,
  setup: {
    hosting: boolean
    code: string
    start: LevelStart | undefined
    name: string | undefined
  },
  events: PartyEvents,
): Party => {
  const inbox: Shared[] = []
  const clock: Clock = { pose: 0, world: 0, seq: 0, last: 0, shown: '' }
  const meeting = meetingOf(setup, events)
  const greeter = greeterOf(link, meeting, events)
  listenTo(link, meeting, greeter, inbox)
  return {
    hosting: setup.hosting,
    code: setup.code,
    seat: () => meeting.seat,
    roster: () => rosterOf(meeting),
    join: (game, before) => joinWith(meeting, game, before),
    spawnAt: (start, exit, partners, own) => {
      const spot = placeWanderer(start, exit, partners, own)
      report(events, spot.faults)
      return spot.value
    },
    exchange: (game, dt) => {
      meeting.latest = game
      const received = inbox
        .splice(0)
        .reduce((current, message) => apply(current, message, clock, events), game)
      const kept = keepPartners(
        received,
        meeting.members.map((member) => member.seat),
      )
      send({ link, clock, meeting }, kept, dt)
      meeting.latest = kept
      watch(meeting, clock)
      return kept
    },
    advance: (depth, won) => {
      if (meeting.start !== undefined) meeting.start = { ...meeting.start, depth }
      broadcast(link, meeting, { kind: 'advance', depth, won })
    },
    close: () => {
      link.close()
    },
  }
}

export const spawnOf = (
  party: Party | undefined,
  level: Level,
  partners: readonly Placed[],
  own: Point | undefined,
): ReturnType<typeof placeWanderer> =>
  party === undefined
    ? placeWanderer(level.spawn, level.exit, partners, own)
    : { value: party.spawnAt(level.spawn, level.exit, partners, own), faults: [] }
