import { createGame, stepGame } from '../game'
import type { Controls, Game, GameEvent, Level } from '../types'

export const idle: Controls = {
  left: false,
  right: false,
  jump: false,
  pulse: false,
  pebble: false,
  aim: null,
}

export const room: Level = {
  name: 'ROOM',
  width: 1000,
  height: 600,
  spawn: { x: 100, y: 470 },
  platforms: [
    { x: 0, y: 0, w: 1000, h: 30, mat: 'stone' },
    { x: 0, y: 0, w: 30, h: 600, mat: 'stone' },
    { x: 970, y: 0, w: 30, h: 600, mat: 'stone' },
    { x: 30, y: 500, w: 400, h: 100, mat: 'stone' },
    { x: 430, y: 500, w: 200, h: 100, mat: 'moss' },
    { x: 630, y: 580, w: 100, h: 20, mat: 'hazard' },
    { x: 730, y: 500, w: 240, h: 100, mat: 'stone' },
  ],
  chimes: [{ x: 300, y: 200, radius: 16 }],
  enemies: [{ x: 800, y: 460, minX: 740, maxX: 960 }],
  eyes: [],
  spiders: [],
  stones: [],
  flares: [],
  halls: [],
  darks: [],
  theme: 'stone',
  key: { root: 0, mode: 'minor' },
  exit: { x: 900, y: 415, w: 44, h: 85 },
  faults: [],
}

export const quietRoom: Level = { ...room, chimes: [], enemies: [] }

export const run = (game: Game, controls: Controls, frames: number, dt = 1 / 60): Game =>
  Array.from({ length: frames }).reduce<Game>((current) => stepGame(current, controls, dt), game)

export const fresh = (level: Level, deaths: number): Game => createGame(level, deaths)

export const settled = (level: Level): Game => run(createGame(level, 0), idle, 30)

export const faultsOf = (game: Game): readonly (string | undefined)[] =>
  game.events
    .filter(
      (event): event is Extract<GameEvent, { kind: 'violation' }> => event.kind === 'violation',
    )
    .map((event) => event.message.split(':', 1)[0])

export const eventKinds = (game: Game): readonly string[] => game.events.map((event) => event.kind)

export const collect = (game: Game, controls: Controls, frames: number): readonly string[] =>
  Array.from({ length: frames }).reduce<{ game: Game; kinds: readonly string[] }>(
    (state) => {
      const next = stepGame(state.game, controls, 1 / 60)
      return { game: next, kinds: [...state.kinds, ...eventKinds(next)] }
    },
    { game, kinds: [] },
  ).kinds
