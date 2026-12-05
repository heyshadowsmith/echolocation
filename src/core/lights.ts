import { bursts, revealAfter, revealTime } from './acts'
import { runOperation as runCavern } from './contracts/cavern/cavern.generated'
import { runOperation as runEchoes } from './contracts/echoes/echoes.generated'
import { cavern } from './cavern'
import { echoes } from './echoes'
import { tunings } from './echoes.tunings'
import { faultOf, violationsOf } from './faults'
import { overlaps } from './geometry'
import { touchedByWave } from './hunters'
import { handOf } from './pebbles'
import { farthestFrom, lightFrom, showAll, sweepOf } from './reveal'
import type { Box, Game, GameEvent, Pebble, Point, Stone, Storm } from './types'

const stormSize = 18

const withEvents = (game: Game, events: readonly GameEvent[]): Game => ({
  ...game,
  events: [...game.events, ...events],
})

const seedBox = (storm: Point): Box => ({
  x: storm.x - stormSize / 2,
  y: storm.y - stormSize / 2,
  w: stormSize,
  h: stormSize,
})

export const lightCave = (game: Game, at: Point): Game => {
  const result = runEchoes(echoes, 'light_storm', { farthest: farthestFrom(game, at) })
  if (!result.ok) return withEvents(game, violationsOf([faultOf('light_storm', result.failures)]))
  const lit = lightFrom(game, at, result.value)
  return showAll({ ...lit, lit: Math.max(game.lit, result.value.lasts) })
}

const takeStorm = (game: Game, index: number): Game => {
  const storm = game.storms[index] as Storm
  const result = runCavern(cavern, 'take_storm', {
    lying: storm.state === 'lying',
    touching: game.status === 'playing' && overlaps(game.player, seedBox(storm)),
    alive: game.status !== 'dead',
    holding: game.player.holding,
  })
  if (!result.ok) return withEvents(game, violationsOf([faultOf('take_storm', result.failures)]))
  if (result.output === 'stays') return game
  const storms = game.storms.map((item, at) =>
    at === index ? { ...item, state: 'held' as const } : item,
  )
  const event: GameEvent = { kind: 'grab', x: storm.x, y: storm.y }
  return withEvents({ ...game, storms, player: { ...game.player, holding: true } }, [event])
}

const burn = (game: Game, dt: number): Game => {
  if (game.lit <= 0) return game
  const result = runEchoes(echoes, 'burn_storm', { left: game.lit, dt })
  if (!result.ok) {
    return withEvents({ ...game, lit: 0 }, violationsOf([faultOf('burn_storm', result.failures)]))
  }
  return result.output === 'burning'
    ? showAll({ ...game, lit: result.value.left })
    : { ...game, lit: 0 }
}

const glint = (game: Game, storm: Storm, dt: number) =>
  revealAfter(touchedByWave(storm, game.waves, game.time, dt), storm.revealed, dt)

export const stepStorms = (game: Game, dt: number): Game => {
  const glints = game.storms.map((storm) => ({ storm, shown: glint(game, storm, dt) }))
  const shown = withEvents(
    { ...game, storms: glints.map((item) => ({ ...item.storm, revealed: item.shown.value })) },
    violationsOf(glints.flatMap((item) => item.shown.faults)),
  )
  return burn(shown, dt)
}

interface Crackle {
  storm: Storm
  events: readonly GameEvent[]
}

const crackleAt = (game: Game, storm: Storm): Point | undefined => {
  if (storm.state === 'lying') return storm
  return storm.state === 'held' && game.player.holding ? handOf(game.player) : undefined
}

const crackleStorm = (game: Game, storm: Storm, dt: number): Crackle => {
  const at = crackleAt(game, storm)
  if (at === undefined) return { storm, events: [] }
  const result = runEchoes(echoes, 'crackle_storm', {
    since: storm.since,
    dt,
    every: tunings.storm.every,
  })
  if (!result.ok)
    return { storm, events: violationsOf([faultOf('crackle_storm', result.failures)]) }
  if (result.output === 'waits') {
    return { storm: { ...storm, since: result.value.since }, events: [] }
  }
  return {
    storm: { ...storm, since: 0, revealed: Math.max(storm.revealed, revealTime / 2) },
    events: [{ kind: 'crackle', x: at.x, y: at.y }],
  }
}

export const crackleStorms = (game: Game, dt: number): Game => {
  const crackles = game.storms.map((storm) => crackleStorm(game, storm, dt))
  return withEvents(
    { ...game, storms: crackles.map((crackle) => crackle.storm) },
    crackles.flatMap((crackle) => crackle.events),
  )
}

export const takeStorms = (game: Game): Game =>
  game.storms.reduce<Game>((current, _, index) => takeStorm(current, index), game)

export interface SeedFlight {
  last: Pebble
  next: Pebble | undefined
}

const burstStorm = (game: Game, at: Point): Game => {
  const index = game.storms.findIndex((storm) => storm.state !== 'burst')
  const storms = game.storms.map((storm, place) =>
    place === index ? { ...storm, ...at, state: 'burst' as const } : storm,
  )
  return lightCave(withEvents({ ...game, storms }, [{ kind: 'storm', ...at }]), at)
}

const burstSeed = (game: Game, flight: SeedFlight): Game => {
  const pebble = flight.next ?? flight.last
  const stopped = flight.next === undefined || !game.pebbles.includes(flight.next)
  const burst = bursts({ bounces: pebble.bounces, stopped })
  const judged = withEvents(game, violationsOf(burst.faults))
  if (!burst.value) return judged
  const pebbles = judged.pebbles.filter((item) => item !== flight.next)
  return burstStorm({ ...judged, pebbles }, { x: pebble.x, y: pebble.y })
}

export const burstSeeds = (game: Game, flights: readonly SeedFlight[]): Game =>
  flights
    .filter((flight) => flight.last.seed)
    .reduce<Game>((current, flight) => burstSeed(current, flight), game)

const callStone = (stone: Stone, dt: number): { stone: Stone; events: readonly GameEvent[] } => {
  if (stone.found) return { stone, events: [] }
  const result = runEchoes(echoes, 'call_stone', {
    since: stone.since,
    dt,
    every: tunings.stoneGlow.every,
  })
  if (!result.ok) return { stone, events: violationsOf([faultOf('call_stone', result.failures)]) }
  if (result.output === 'waits')
    return { stone: { ...stone, since: result.value.since }, events: [] }
  return {
    stone: { ...stone, since: 0, revealed: Math.max(stone.revealed, revealTime / 2) },
    events: [{ kind: 'call', x: stone.x, y: stone.y }],
  }
}

export const callStones = (game: Game, dt: number): Game => {
  const calls = game.stones.map((stone) => callStone(stone, dt))
  return withEvents(
    { ...game, stones: calls.map((call) => call.stone) },
    calls.flatMap((call) => call.events),
  )
}

const glowAt = (game: Game, event: Extract<GameEvent, { kind: 'found' }>): Game => {
  const result = runEchoes(echoes, 'glow_stone', { found: event.found, total: event.total })
  if (!result.ok) return withEvents(game, violationsOf([faultOf('glow_stone', result.failures)]))
  const glow = result.value
  if (glow.last_one) return lightCave(game, event)
  const light = { speed: tunings.waveSpeed, lasts: glow.lasts }
  return lightFrom(game, event, light, glow.radius)
}

export const glowStones = (game: Game): Game =>
  game.events.reduce<Game>(
    (current, event) => (event.kind === 'found' ? glowAt(current, event) : current),
    game,
  )

export const kindleStorms = (game: Game): Game =>
  game.events.reduce<Game>(
    (current, event) => (event.kind === 'storm' ? lightCave(current, event) : current),
    game,
  )

export const revealCave = (game: Game): Game => {
  const exit = {
    x: game.level.exit.x + game.level.exit.w / 2,
    y: game.level.exit.y + game.level.exit.h / 2,
  }
  const sweep = sweepOf(farthestFrom(game, exit))
  const lit = showAll(lightFrom(game, exit, sweep.value))
  return { ...lit, events: [...lit.events, ...violationsOf(sweep.faults)] }
}
