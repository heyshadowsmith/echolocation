import { revealAfter, revealTime } from './acts'
import type { Judged } from './faults'
import { centerOf, overlaps } from './geometry'
import { touchedByWave } from './hunters'
import { bodyOfPose } from './player'
import type { Game, Partner, PartnerPose, Pebble, Player, WorldSnapshot } from './types'

const footingOf = (game: Game): Pick<PartnerPose, 'footing'> => {
  const footing = game.footing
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

export const withPartners = (game: Game, partners: readonly Partner[]): Game =>
  game.party === undefined ? game : { ...game, party: { ...game.party, partners } }

export const partnersOf = (game: Game): readonly Partner[] => game.party?.partners ?? []

export const meetPartner = (game: Game, seat: number, pose: PartnerPose): Game => {
  const known = partnersOf(game).find((partner) => partner.seat === seat)
  const met: Partner = { seat, pose, revealed: known?.revealed ?? 0, silentFor: 0, present: true }
  const others = partnersOf(game).filter((partner) => partner.seat !== seat)
  return withPartners(
    game,
    [...others, met].sort((a, b) => a.seat - b.seat),
  )
}

export const keepPartners = (game: Game, seats: readonly number[]): Game =>
  withPartners(
    game,
    partnersOf(game).filter((partner) => seats.includes(partner.seat)),
  )

export const catchPebble = (game: Game, pebble: Pebble): Game =>
  game.party?.runsWorld === false
    ? game
    : { ...game, pebbles: [...game.pebbles, { ...pebble, partner: true }] }

const playing = (partner: Partner): boolean =>
  partner.present && partner.pose.alive && !partner.pose.home

export const partnerBodies = (game: Game): readonly Player[] =>
  partnersOf(game)
    .filter((partner) => playing(partner))
    .map((partner) => bodyOfPose(partner.pose))

export interface Shown {
  seat: number
  body: Player
  shown: number
}

export const partnersShown = (game: Game): readonly Shown[] =>
  partnersOf(game)
    .filter((partner) => playing(partner))
    .map((partner) => ({
      seat: partner.seat,
      body: bodyOfPose(partner.pose),
      shown: Math.min(1, partner.revealed / revealTime),
    }))

export const worldOf = (game: Game, seq: number): WorldSnapshot => ({
  seq,
  level: game.level.name,
  hunters: game.hunters,
  eyes: game.eyes,
  spiders: game.spiders,
  chimes: game.chimes,
  ledges: game.ledges.map((ledge) => ({ state: ledge.state, timer: ledge.timer })),
  stones: game.stones,
  flares: game.flares,
  lit: game.lit,
  walls: game.walls.map((wall) => ({ state: wall.state, timer: wall.timer })),
})

export const revealPartner = (game: Game, partner: Partner, dt: number): Judged<number> =>
  revealAfter(
    touchedByWave(centerOf(bodyOfPose(partner.pose)), game.waves, game.time, dt),
    partner.revealed,
    dt,
  )

export const onCrumble = (game: Game): boolean => {
  const feet = { x: game.player.x, y: game.player.y + game.player.h, w: game.player.w, h: 2 }
  return game.ledges.some((ledge) => ledge.state !== 'fallen' && overlaps(feet, ledge.platform))
}

export const runsWorld = (game: Game): boolean => game.party?.runsWorld !== false
