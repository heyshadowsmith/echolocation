import { revealAfter, revealTime } from './acts'
import { runOperation as runCavern } from './contracts/cavern/cavern.generated'
import { runOperation as runEchoes } from './contracts/echoes/echoes.generated'
import { cavern } from './cavern'
import { echoes } from './echoes'
import { tunings } from './echoes.tunings'
import { faultOf, violationsOf } from './faults'
import { overlaps } from './geometry'
import { touchedByWave } from './hunters'
import { bodiesOf } from './ledges'
import { farthestFrom, lightFrom, showAll, sweepOf } from './reveal'
import type { Flare, Game, GameEvent, Point, Stone } from './types'

const flareSize = 18

const withEvents = (game: Game, events: readonly GameEvent[]): Game => ({
  ...game,
  events: [...game.events, ...events],
})

const touching = (game: Game, flare: Flare): boolean =>
  bodiesOf(game).some((body) =>
    overlaps(body, {
      x: flare.x - flareSize / 2,
      y: flare.y - flareSize / 2,
      w: flareSize,
      h: flareSize,
    }),
  )

export const lightCave = (game: Game, at: Point): Game => {
  const result = runEchoes(echoes, 'light_flare', { farthest: farthestFrom(game, at) })
  if (!result.ok) return withEvents(game, violationsOf([faultOf('light_flare', result.failures)]))
  const lit = lightFrom(game, at, result.value)
  return showAll({ ...lit, lit: Math.max(game.lit, result.value.lasts) })
}

const takeFlare = (game: Game, index: number): Game => {
  const flare = game.flares[index] as Flare
  const result = runCavern(cavern, 'take_flare', {
    taken: flare.taken,
    touching: touching(game, flare),
    alive: game.status !== 'dead',
  })
  if (!result.ok) return withEvents(game, violationsOf([faultOf('take_flare', result.failures)]))
  if (result.output !== 'lights') return game
  const flares = game.flares.map((item, at) => (at === index ? { ...item, taken: true } : item))
  const event: GameEvent = { kind: 'flare', x: flare.x, y: flare.y }
  return lightCave(withEvents({ ...game, flares }, [event]), flare)
}

const burn = (game: Game, dt: number): Game => {
  if (game.lit <= 0) return game
  const result = runEchoes(echoes, 'burn_flare', { left: game.lit, dt })
  if (!result.ok) {
    return withEvents({ ...game, lit: 0 }, violationsOf([faultOf('burn_flare', result.failures)]))
  }
  return result.output === 'burning'
    ? showAll({ ...game, lit: result.value.left })
    : { ...game, lit: 0 }
}

const glint = (game: Game, flare: Flare, dt: number) =>
  revealAfter(touchedByWave(flare, game.waves, game.time, dt), flare.revealed, dt)

export const stepFlares = (game: Game, dt: number): Game => {
  const glints = game.flares.map((flare) => ({ flare, shown: glint(game, flare, dt) }))
  const shown = withEvents(
    { ...game, flares: glints.map((item) => ({ ...item.flare, revealed: item.shown.value })) },
    violationsOf(glints.flatMap((item) => item.shown.faults)),
  )
  const taken = shown.flares.reduce<Game>((current, _, index) => takeFlare(current, index), shown)
  return burn(taken, dt)
}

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

export const kindleFlares = (game: Game): Game =>
  game.events.reduce<Game>(
    (current, event) => (event.kind === 'flare' ? lightCave(current, event) : current),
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
