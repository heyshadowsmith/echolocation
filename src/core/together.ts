import { onCrumble, partnersOf, revealPartner, withPartners } from './fellows'
import { runOperation } from './contracts/party/party.generated'
import { faultOf, violationsOf, type Judged } from './faults'
import { glowStones, kindleStorms, revealCave } from './lights'
import { party } from './party'
import { promises } from './party.promises'
import { tunings } from './party.tunings'
import { wipeInk } from './secrets'
import { emitSounds } from './sounds'
import type {
  Box,
  Game,
  GameEvent,
  Ledge,
  Partner,
  Platform,
  Point,
  Sound,
  Storm,
  Wall,
  WorldSnapshot,
} from './types'

export { catchStomp } from './stomping'
export { catchPebble, keepPartners, meetPartner, partnersShown, poseOf, worldOf } from './fellows'

export const protocolVersion = 6

const room = promises.roomCode

const faulted = (game: Game, faults: readonly string[]): Game =>
  faults.length === 0 ? game : { ...game, events: [...game.events, ...violationsOf(faults)] }

export const roomFrom = (picks: readonly number[]): string =>
  picks
    .slice(0, room.length)
    .map((pick) => room.alphabet.charAt(Math.floor(pick * room.alphabet.length)))
    .join('')

export const checkRoom = (code: string): Judged<string | undefined> => {
  const result = runOperation(party, 'check_room', { code: code.trim().toUpperCase() })
  if (!result.ok) return { value: undefined, faults: [faultOf('check_room', result.failures)] }
  return { value: result.output === 'room' ? result.value.code : undefined, faults: [] }
}

export const greets = (theirs: number): Judged<boolean> => {
  const result = runOperation(party, 'greet', { ours: protocolVersion, theirs })
  return result.ok
    ? { value: result.output === 'welcome', faults: [] }
    : { value: false, faults: [faultOf('greet', result.failures)] }
}

export const joinParty = (game: Game, hosting: boolean, seat: number): Game => {
  const result = runOperation(party, 'split_roles', { hosting })
  const runsWorld = result.ok ? result.value.runs_world : hosting
  const faults = result.ok ? [] : [faultOf('split_roles', result.failures)]
  return faulted({ ...game, party: { hosting, runsWorld, seat, partners: [] } }, faults)
}

export const seatGuest = (taken: readonly number[]): Judged<number | undefined> => {
  const result = runOperation(party, 'seat_guest', { taken: [...taken] })
  if (!result.ok) return { value: undefined, faults: [faultOf('seat_guest', result.failures)] }
  return { value: result.output === 'seated' ? result.value.seat : undefined, faults: [] }
}

export const colorOf = (seat: number): Judged<string> => {
  const result = runOperation(party, 'paint_player', { seat, palette: [...tunings.palette] })
  return result.ok
    ? { value: result.value.color, faults: [] }
    : { value: tunings.palette[0], faults: [faultOf('paint_player', result.failures)] }
}

export const roomEnds = (hosting: boolean): Judged<boolean> => {
  const result = runOperation(party, 'drop_link', { hosting })
  return result.ok
    ? { value: result.output === 'room_ends', faults: [] }
    : { value: !hosting, faults: [faultOf('drop_link', result.failures)] }
}

export const shareNow = (kind: 'pose' | 'world', since: number): Judged<number | undefined> => {
  const result = runOperation(party, 'pace_share', { since, every: tunings.shareEvery[kind] })
  if (!result.ok) return { value: undefined, faults: [faultOf('pace_share', result.failures)] }
  return { value: result.output === 'send' ? undefined : result.value.since, faults: [] }
}

export const nameFrom = (typed: string): Judged<string | undefined> => {
  const result = runOperation(party, 'check_name', { name: typed.trim() })
  if (!result.ok) return { value: undefined, faults: [faultOf('check_name', result.failures)] }
  return { value: result.output === 'named' ? result.value.name : undefined, faults: [] }
}

export const noteFooting = (game: Game): Game => {
  const result = runOperation(party, 'note_footing', {
    grounded: game.player.grounded,
    alive: game.status !== 'dead',
    crumbles: onCrumble(game),
    x: game.player.x,
    y: game.player.y,
  })
  if (!result.ok) return faulted(game, [faultOf('note_footing', result.failures)])
  return result.output === 'footing' ? { ...game, footing: result.value } : game
}

type Placed = Pick<Partner, 'pose' | 'present'>

export const placeWanderer = (
  start: Point,
  exit: Box,
  partners: readonly Placed[],
  own?: Point,
): Judged<Point> => {
  const result = runOperation(party, 'place_wanderer', {
    has_own: own !== undefined,
    own_x: own?.x ?? start.x,
    own_y: own?.y ?? start.y,
    partners: partners.map((partner) => ({
      here: partner.present,
      alive: partner.pose.alive,
      home: partner.pose.home,
      has_footing: partner.pose.footing !== undefined,
      footing_x: partner.pose.footing?.x ?? start.x,
      footing_y: partner.pose.footing?.y ?? start.y,
    })),
    exit_x: exit.x + exit.w / 2,
    exit_y: exit.y + exit.h / 2,
    start_x: start.x,
    start_y: start.y,
  })
  return result.ok
    ? { value: result.value, faults: [] }
    : { value: start, faults: [faultOf('place_wanderer', result.failures)] }
}

export const hearPartner = (game: Game, seat: number, sounds: readonly Sound[]): Game =>
  emitSounds(
    game,
    sounds.map((sound) => ({ ...sound, heard: true, from: seat })),
  )

export const soundsToShare = (game: Game): Judged<readonly Sound[]> =>
  game.events.reduce<Judged<readonly Sound[]>>(
    (shared, event) => {
      if (event.kind !== 'sound') return shared
      const result = runOperation(party, 'forward_sound', { heard: event.source.heard ?? false })
      if (!result.ok) {
        return { ...shared, faults: [...shared.faults, faultOf('forward_sound', result.failures)] }
      }
      return result.output === 'forward'
        ? { ...shared, value: [...shared.value, event.source] }
        : shared
    },
    { value: [], faults: [] },
  )

interface Opened {
  ledges: readonly Ledge[]
  walls: readonly Wall[]
}

const platformsWith = (game: Game, opened: Opened): readonly Platform[] => {
  const crumbling = new Set(game.ledges.map((ledge) => ledge.platform))
  const gone = new Set(
    opened.walls.filter((wall) => wall.state === 'open').map((wall) => wall.platform),
  )
  return [
    ...game.level.platforms.filter((platform) => !crumbling.has(platform) && !gone.has(platform)),
    ...opened.ledges.filter((ledge) => ledge.state !== 'fallen').map((ledge) => ledge.platform),
  ]
}

interface WallTaken {
  events: readonly GameEvent[]
  wiped: readonly Platform[]
  faults: readonly string[]
}

const takeWall = (before: Wall, wall: Wall): WallTaken => {
  const result = runOperation(party, 'take_wall', {
    was: before.state,
    now: wall.state,
  })
  if (!result.ok) return { events: [], wiped: [], faults: [faultOf('take_wall', result.failures)] }
  const marks = result.value
  const { x, y, w, h } = wall.platform
  return {
    events: [
      ...(marks.struck ? [{ kind: 'struck', x, y, w, h } as const] : []),
      ...(marks.shattered ? [{ kind: 'opened', x, y, w, h } as const] : []),
    ],
    wiped: marks.wipes_ink ? [wall.platform] : [],
    faults: [],
  }
}

export const takeWorld = (game: Game, snapshot: WorldSnapshot, last: number): Judged<Game> => {
  const result = runOperation(party, 'accept_world', {
    last,
    seq: snapshot.seq,
    same_level: snapshot.level === game.level.name,
  })
  if (!result.ok) return { value: game, faults: [faultOf('accept_world', result.failures)] }
  if (result.output === 'stale') return { value: game, faults: [] }
  const ledges = game.ledges.map((ledge, index) => ({ ...ledge, ...snapshot.ledges[index] }))
  const walls = game.walls.map((wall, index) => ({ ...wall, ...snapshot.walls[index] }))
  const taken = game.walls.map((before, index) => takeWall(before, walls[index] as Wall))
  const lights = lightsOf(game, snapshot)
  const shown: Game = {
    ...game,
    hunters: snapshot.hunters,
    eyes: snapshot.eyes,
    spiders: snapshot.spiders,
    chimes: snapshot.chimes,
    stones: snapshot.stones.length === game.stones.length ? snapshot.stones : game.stones,
    storms: mergeStorms(game.storms, snapshot.storms),
    lit: snapshot.lit,
    ledges,
    walls,
    level: { ...game.level, platforms: platformsWith(game, { ledges, walls }) },
    strokes: wipeInk(
      game.strokes,
      taken.flatMap((item) => item.wiped),
    ),
    events: [...game.events, ...taken.flatMap((item) => item.events)],
  }
  const lit = glowStones(kindleStorms({ ...shown, events: lights }))
  return {
    value: { ...lit, events: [...shown.events, ...lit.events] },
    faults: taken.flatMap((item) => item.faults),
  }
}

const mergeStorms = (own: readonly Storm[], shared: readonly Storm[]): readonly Storm[] =>
  shared.length === own.length
    ? own.map((storm, index) => {
        const sent = shared[index] as Storm
        return sent.state === 'burst' ? sent : storm
      })
    : own

const lightsOf = (game: Game, snapshot: WorldSnapshot): readonly GameEvent[] => {
  const total = snapshot.stones.length
  const found = snapshot.stones.filter((stone) => stone.found).length
  return [
    ...snapshot.storms.flatMap((storm, index) =>
      storm.state === 'burst' && game.storms[index]?.state !== 'burst'
        ? [{ kind: 'storm', x: storm.x, y: storm.y } as const]
        : [],
    ),
    ...snapshot.stones.flatMap((stone, index) =>
      stone.found && game.stones[index]?.found === false
        ? [{ kind: 'found', x: stone.x, y: stone.y, found, total } as const]
        : [],
    ),
  ]
}

const finish = (game: Game): Game => {
  if (game.status !== 'home') return game
  const result = runOperation(party, 'finish_level', {
    home: true,
    partners: partnersOf(game).map((partner) => ({
      present: partner.present,
      alive: partner.pose.alive,
      home: partner.pose.home,
    })),
  })
  if (!result.ok) return faulted(game, [faultOf('finish_level', result.failures)])
  return result.output === 'finished'
    ? revealCave({ ...game, status: 'escaped', statusTime: 0 })
    : game
}

const followPartner = (game: Game, partner: Partner, dt: number): Judged<Partner> => {
  const silentFor = partner.silentFor + dt
  const heard = runOperation(party, 'hear_partner', { silent_for: silentFor })
  const shown = revealPartner(game, partner, dt)
  return {
    value: {
      ...partner,
      silentFor,
      present: heard.ok ? heard.output === 'present' : partner.present,
      revealed: shown.value,
    },
    faults: [...(heard.ok ? [] : [faultOf('hear_partner', heard.failures)]), ...shown.faults],
  }
}

export const partnerTurn = (game: Game, dt: number): Game => {
  const followed = partnersOf(game).map((partner) => followPartner(game, partner, dt))
  return finish(
    faulted(
      withPartners(
        game,
        followed.map((item) => item.value),
      ),
      followed.flatMap((item) => item.faults),
    ),
  )
}

export const followLevel = (
  ours: number,
  theirs: number,
  won: boolean,
): Judged<{ depth: number; won: boolean }> => {
  const result = runOperation(party, 'follow_level', { ours, theirs, won })
  if (!result.ok) {
    return {
      value: { depth: ours, won: false },
      faults: [faultOf('follow_level', result.failures)],
    }
  }
  if (result.output === 'end_together') return { value: { depth: ours, won: true }, faults: [] }
  return { value: { depth: result.value.depth, won: false }, faults: [] }
}
