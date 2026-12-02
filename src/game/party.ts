import {
  catchPebble,
  greets,
  hearPartner,
  joinParty,
  meetPartner,
  nameFrom,
  placeWanderer,
  poseOf,
  protocolVersion,
  shareNow,
  soundsToShare,
  takeWorld,
  worldOf,
} from '@/core/together'
import type { Game, LevelStart, Partner, PartnerPose, PartyMessage, Point } from '@/core/types'
import type { Link } from '@/ports/link'

export type PartnerState = 'waiting' | 'here' | 'lost'

export interface PartyEvents {
  start: (start: LevelStart, host: PartnerPose | undefined) => void
  advance: (depth: number, won: boolean) => void
  partner: (state: PartnerState) => void
  refused: (reason: string) => void
  fault: (message: string) => void
}

export interface Party {
  hosting: boolean
  code: string
  join: (game: Game, before: Game | undefined) => Game
  spawnAt: (start: Point, partner: Pick<Partner, 'pose' | 'present'> | undefined) => Point
  partnerName: () => string | undefined
  exchange: (game: Game, dt: number) => Game
  advance: (depth: number, won: boolean) => void
  close: () => void
}

interface Clock {
  pose: number
  world: number
  seq: number
  last: number
  present: boolean
}

const report = (events: PartyEvents, faults: readonly string[]) => {
  for (const fault of faults) events.fault(fault)
}

interface Meeting {
  hosting: boolean
  start: LevelStart | undefined
  name: string | undefined
  partnerName: string | undefined
  host: PartnerPose | undefined
  latest: Game | undefined
}

const greet = (
  message: Extract<PartyMessage, { kind: 'hello' }>,
  events: PartyEvents,
  meeting: Meeting,
) => {
  const welcome = greets(message.version)
  report(events, welcome.faults)
  if (!welcome.value) {
    events.refused('Your partner has another version of the game. Both of you need to reload it.')
    return
  }
  const named = nameFrom(message.name ?? '')
  report(events, named.faults)
  meeting.partnerName = named.value
  events.partner('here')
  if (meeting.hosting || message.start === undefined) return
  meeting.host = message.pose
  events.start(message.start, message.pose)
}

const meetingOf = (setup: Pick<Meeting, 'hosting' | 'start' | 'name'>): Meeting => ({
  ...setup,
  partnerName: undefined,
  host: undefined,
  latest: undefined,
})

const helloOf = (meeting: Meeting): PartyMessage => {
  const name = meeting.name === undefined ? {} : { name: meeting.name }
  const { start, latest } = meeting
  if (!meeting.hosting || start === undefined)
    return { kind: 'hello', version: protocolVersion, ...name }
  const pose = latest === undefined ? {} : { pose: poseOf(latest) }
  return { kind: 'hello', version: protocolVersion, start, ...pose, ...name }
}

const apply = (game: Game, message: PartyMessage, clock: Clock, events: PartyEvents): Game => {
  switch (message.kind) {
    case 'pose': {
      return meetPartner(game, message.pose)
    }
    case 'sounds': {
      return hearPartner(game, message.sounds)
    }
    case 'throw': {
      return catchPebble(game, message.pebble)
    }
    case 'world': {
      if (game.party?.runsWorld !== false) return game
      const taken = takeWorld(game, message.world, clock.last)
      report(events, taken.faults)
      clock.last = Math.max(clock.last, taken.value === game ? clock.last : message.world.seq)
      return taken.value
    }
    case 'hello':
    case 'advance': {
      return game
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
  events: PartyEvents
}

const send = ({ link, clock, events }: Wire, game: Game, dt: number) => {
  const pose = due('pose', clock.pose + dt, events)
  clock.pose = pose ?? 0
  if (pose === undefined) link.send({ kind: 'pose', pose: poseOf(game) })
  if (game.party?.runsWorld === true) {
    const world = due('world', clock.world + dt, events)
    clock.world = world ?? 0
    clock.seq += world === undefined ? 1 : 0
    if (world === undefined) link.send({ kind: 'world', world: worldOf(game, clock.seq) })
  }
  const sounds = soundsToShare(game)
  report(events, sounds.faults)
  if (sounds.value.length > 0) link.send({ kind: 'sounds', sounds: sounds.value })
  const thrown = game.events.some((event) => event.kind === 'throw')
  const pebble = game.pebbles.filter((item) => item.partner !== true).at(-1)
  if (game.party?.runsWorld === false && thrown && pebble !== undefined) {
    link.send({ kind: 'throw', pebble })
  }
}

const watch = (game: Game, clock: Clock, events: PartyEvents) => {
  const present = game.party?.partner?.present === true
  if (present !== clock.present) events.partner(present ? 'here' : 'lost')
  clock.present = present
}

const listenTo = (link: Link, meeting: Meeting, events: PartyEvents, inbox: PartyMessage[]) => {
  link.listen({
    open: () => {
      link.send(helloOf(meeting))
    },
    close: () => {
      events.partner('lost')
    },
    message: (message) => {
      if (message.kind === 'hello') greet(message, events, meeting)
      else if (message.kind === 'advance') events.advance(message.depth, message.won)
      else inbox.push(message)
    },
  })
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
  const inbox: PartyMessage[] = []
  const clock: Clock = { pose: 0, world: 0, seq: 0, last: 0, present: false }
  const meeting = meetingOf(setup)
  listenTo(link, meeting, events, inbox)
  return {
    hosting: setup.hosting,
    code: setup.code,
    join: (game, before) => {
      const joined = joinParty(game, setup.hosting)
      const partner = before?.party?.partner
      const { host } = meeting
      meeting.host = undefined
      if (partner === undefined) return host === undefined ? joined : meetPartner(joined, host)
      return joined.party === undefined
        ? joined
        : { ...joined, party: { ...joined.party, partner } }
    },
    spawnAt: (start, partner) => {
      const spot = placeWanderer(start, partner)
      report(events, spot.faults)
      return spot.value
    },
    partnerName: () => meeting.partnerName,
    exchange: (game, dt) => {
      meeting.latest = game
      const received = inbox
        .splice(0)
        .reduce((current, message) => apply(current, message, clock, events), game)
      send({ link, clock, events }, received, dt)
      watch(received, clock, events)
      return received
    },
    advance: (depth, won) => {
      if (meeting.start !== undefined) meeting.start = { ...meeting.start, depth }
      link.send({ kind: 'advance', depth, won })
    },
    close: () => {
      link.close()
    },
  }
}
