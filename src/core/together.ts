import { revealAfter, revealTime } from './acts'
import { runOperation } from './contracts/party/party.generated'
import { faultOf, violationsOf, type Judged } from './faults'
import { centerOf } from './geometry'
import { touchedByWave } from './hunters'
import { party } from './party'
import { promises } from './party.promises'
import { tunings } from './party.tunings'
import { bodyOfPose } from './player'
import { revealCave } from './reveal'
import { wipeInk } from './secrets'
import { emitSounds } from './sounds'
import type {
  Game,
  GameEvent,
  Ledge,
  Partner,
  PartnerPose,
  Player,
  Pebble,
  Platform,
  Point,
  Sound,
  Wall,
  WorldSnapshot,
} from './types'

export const protocolVersion = 4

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

export const joinParty = (game: Game, hosting: boolean): Game => {
  const result = runOperation(party, 'split_roles', { hosting })
  const runsWorld = result.ok ? result.value.runs_world : hosting
  const faults = result.ok ? [] : [faultOf('split_roles', result.failures)]
  return faulted({ ...game, party: { hosting, runsWorld, partner: undefined } }, faults)
}

export const runsWorld = (game: Game): boolean => game.party?.runsWorld !== false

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

const footed = (game: Game): Game => {
  if (game.party === undefined) return game
  const result = runOperation(party, 'note_footing', {
    grounded: game.player.grounded,
    alive: game.status !== 'dead',
    x: game.player.x,
    y: game.player.y,
  })
  if (!result.ok) return faulted(game, [faultOf('note_footing', result.failures)])
  return result.output === 'footing'
    ? { ...game, party: { ...game.party, footing: result.value } }
    : game
}

export const placeWanderer = (
  start: Point,
  partner: Pick<Partner, 'pose' | 'present'> | undefined,
): Judged<Point> => {
  const footing = partner?.pose.footing ?? start
  const result = runOperation(party, 'place_wanderer', {
    partner_here: partner?.present ?? false,
    partner_alive: partner?.pose.alive ?? false,
    partner_home: partner?.pose.home ?? false,
    has_footing: partner?.pose.footing !== undefined,
    footing_x: footing.x,
    footing_y: footing.y,
    start_x: start.x,
    start_y: start.y,
  })
  return result.ok
    ? { value: result.value, faults: [] }
    : { value: start, faults: [faultOf('place_wanderer', result.failures)] }
}

const footingOf = (game: Game): Pick<PartnerPose, 'footing'> => {
  const footing = game.party?.footing
  return footing === undefined ? {} : { footing }
}

export const poseOf = (game: Game): PartnerPose => ({
  x: game.player.x,
  y: game.player.y,
  vx: game.player.vx,
  vy: game.player.vy,
  facing: game.player.facing,
  grounded: game.player.grounded,
  cling: game.player.cling,
  aiming: game.player.aiming,
  aim: game.player.aim,
  charging: game.player.charging,
  charge: game.player.charge,
  alive: game.status !== 'dead',
  home: game.status === 'home' || game.status === 'escaped',
  ...footingOf(game),
})

const withPartner = (game: Game, partner: Partner): Game =>
  game.party === undefined ? game : { ...game, party: { ...game.party, partner } }

export const meetPartner = (game: Game, pose: PartnerPose): Game =>
  withPartner(game, {
    pose,
    revealed: game.party?.partner?.revealed ?? 0,
    silentFor: 0,
    present: true,
  })

export const hearPartner = (game: Game, sounds: readonly Sound[]): Game =>
  emitSounds(
    game,
    sounds.map((sound) => ({ ...sound, heard: true })),
  )

export const catchPebble = (game: Game, pebble: Pebble): Game =>
  runsWorld(game) ? { ...game, pebbles: [...game.pebbles, { ...pebble, partner: true }] } : game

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

export const worldOf = (game: Game, seq: number): WorldSnapshot => ({
  seq,
  level: game.level.name,
  hunters: game.hunters,
  eyes: game.eyes,
  spiders: game.spiders,
  chimes: game.chimes,
  ledges: game.ledges.map((ledge) => ({ state: ledge.state, timer: ledge.timer })),
  stones: game.stones,
  walls: game.walls.map((wall) => ({ state: wall.state, timer: wall.timer })),
})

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
  return {
    value: {
      ...game,
      hunters: snapshot.hunters,
      eyes: snapshot.eyes,
      spiders: snapshot.spiders,
      chimes: snapshot.chimes,
      stones: snapshot.stones.length === game.stones.length ? snapshot.stones : game.stones,
      ledges,
      walls,
      level: { ...game.level, platforms: platformsWith(game, { ledges, walls }) },
      strokes: wipeInk(
        game.strokes,
        taken.flatMap((item) => item.wiped),
      ),
      events: [...game.events, ...taken.flatMap((item) => item.events)],
    },
    faults: taken.flatMap((item) => item.faults),
  }
}

const finish = (game: Game, partner: Partner | undefined): Game => {
  if (game.status !== 'home') return game
  const result = runOperation(party, 'finish_level', {
    home: true,
    partner_home: partner?.pose.home ?? false,
    partner_present: partner?.present ?? false,
  })
  if (!result.ok) return faulted(game, [faultOf('finish_level', result.failures)])
  return result.output === 'finished'
    ? revealCave({ ...game, status: 'escaped', statusTime: 0 })
    : game
}

const followPartner = (game: Game, partner: Partner, dt: number): Judged<Partner> => {
  const silentFor = partner.silentFor + dt
  const heard = runOperation(party, 'hear_partner', { silent_for: silentFor })
  const body = bodyOfPose(partner.pose)
  const shown = revealAfter(
    touchedByWave(centerOf(body), game.waves, game.time, dt),
    partner.revealed,
    dt,
  )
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

export const partnerTurn = (before: Game, dt: number): Game => {
  const game = footed(before)
  const partner = game.party?.partner
  if (partner === undefined) return finish(game, undefined)
  const followed = followPartner(game, partner, dt)
  return finish(faulted(withPartner(game, followed.value), followed.faults), followed.value)
}

export const partnerBody = (game: Game): { body: Player; shown: number } | undefined => {
  const partner = game.party?.partner
  const playing = partner?.present === true && partner.pose.alive && !partner.pose.home
  return playing
    ? { body: bodyOfPose(partner.pose), shown: Math.min(1, partner.revealed / revealTime) }
    : undefined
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
