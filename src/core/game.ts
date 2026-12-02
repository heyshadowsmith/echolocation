import { resolveContacts } from './contacts'
import { revealCave } from './reveal'
import { createEye } from './eyes'
import { createHunter } from './hunters'
import { createLedges } from './ledges'
import { createPlayer } from './player'
import { createLocks } from './rooms'
import { createStones, createWalls } from './secrets'
import { violationsOf } from './faults'
import { createSpider } from './spiders'
import { emitSound } from './sounds'
import type { Controls, Game, Level, Point } from './types'

import { actPebbles, actPlayer } from './player-turn'
import { arrived, togetherTurn, worldTurn } from './world-turn'
export const createGame = (level: Level, deaths: number, spawn: Point = level.spawn): Game =>
  emitSound(
    {
      level,
      time: 0,
      status: 'playing',
      statusTime: 0,
      deaths,
      player: createPlayer(spawn),
      hunters: level.enemies.map((spot) => createHunter(spot)),
      eyes: level.eyes.map((spot) => createEye(spot)),
      spiders: level.spiders.map((spot) => createSpider(spot)),
      ledges: createLedges(level),
      stones: createStones(level),
      walls: createWalls(level),
      locks: createLocks(level),
      pebbles: [],
      chimes: level.chimes.map((spot) => ({ ...spot, remaining: 0, pulseTimer: 0, revealed: 0 })),
      waves: [],
      strokes: [],
      pending: [],
      exitLit: 0,
      events: violationsOf(level.faults),
    },
    { x: spawn.x + 9, y: spawn.y + 10, verb: 'tap', surface: 'air', intensity: 0 },
  )

export const stepGame = (game: Game, controls: Controls, dt: number): Game => {
  const fresh: Game = { ...game, time: game.time + dt, events: [] }
  if (game.status !== 'playing') {
    const waited = { ...fresh, statusTime: game.statusTime + dt }
    return game.party === undefined ? waited : togetherTurn(waited, dt)
  }
  const played = actPebbles(actPlayer(fresh, controls, dt), dt)
  const resolved = resolveContacts(worldTurn(played, dt))
  if (game.party !== undefined) return togetherTurn(arrived(resolved), dt)
  return resolved.status === 'escaped' ? revealCave(resolved) : resolved
}
