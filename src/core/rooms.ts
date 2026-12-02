import { cavern } from './cavern'
import { runOperation as runCavern } from './contracts/cavern/cavern.generated'
import { runOperation as runEchoes } from './contracts/echoes/echoes.generated'
import { echoes } from './echoes'
import { tunings } from './echoes.tunings'
import { faultOf, violationsOf } from './faults'
import { bodiesOf } from './ledges'
import { withoutPlatform } from './secrets'
import type { Box, Game, GameEvent, Level, Lock, Pending, Point, Sound } from './types'

const demoGap = 0.9

export const createLocks = (level: Level): readonly Lock[] =>
  level.locks.map((spot) => ({ ...spot, open: false, progress: 0, shown: false }))

const inside = (box: Box, point: Point): boolean =>
  point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h

export const inDark = (game: Game, point: Point): boolean =>
  game.level.darks.some((box) => inside(box, point))

export const isBell = (game: Game, chime: number): boolean =>
  game.locks.some((lock) => lock.bells.includes(chime))

const withLock = (game: Game, index: number, lock: Lock, events: readonly GameEvent[]): Game => ({
  ...game,
  locks: game.locks.map((item, at) => (at === index ? lock : item)),
  events: [...game.events, ...events],
})

const answerBell = (game: Game, index: number, chime: number): Game => {
  const lock = game.locks[index]
  if (lock === undefined || lock.open || !lock.bells.includes(chime)) return game
  const result = runCavern(cavern, 'try_lock', {
    expected: lock.order[lock.progress] ?? 0,
    struck: chime,
    progress: lock.progress,
    length: lock.order.length,
  })
  if (!result.ok)
    return withLock(game, index, lock, violationsOf([faultOf('try_lock', result.failures)]))
  switch (result.output) {
    case 'opens': {
      const { gate } = lock
      const event: GameEvent = { kind: 'opened', x: gate.x, y: gate.y, h: gate.h }
      return withLock(withoutPlatform(game, gate), index, { ...lock, open: true }, [event])
    }
    case 'advances': {
      return withLock(game, index, { ...lock, progress: result.value.progress }, [])
    }
    case 'resets': {
      return withLock(game, index, { ...lock, progress: 0, shown: false }, [])
    }
  }
}

export const ringBell = (game: Game, chime: number): Game =>
  game.locks.reduce((current, _, index) => answerBell(current, index, chime), game)

const entered = (game: Game, lock: Lock): boolean =>
  bodiesOf(game).some((body) => body.x >= lock.entry && body.x <= lock.gate.x)

const showLock = (
  game: Game,
  lock: Lock,
): { lock: Lock; pending: readonly Pending[]; faults: readonly string[] } => {
  const result = runCavern(cavern, 'show_lock', {
    entered: entered(game, lock),
    shown: lock.shown,
    open: lock.open,
  })
  if (!result.ok) return { lock, pending: [], faults: [faultOf('show_lock', result.failures)] }
  if (result.output === 'wait') return { lock, pending: [], faults: [] }
  const pending = lock.order.map((chime, step) => ({
    kind: 'demo' as const,
    at: game.time + demoGap * (step + 1),
    chime,
  }))
  return { lock: { ...lock, shown: true }, pending, faults: [] }
}

export const showLocks = (game: Game): Game => {
  const shown = game.locks.map((lock) => showLock(game, lock))
  return {
    ...game,
    locks: shown.map((item) => item.lock),
    pending: [...game.pending, ...shown.flatMap((item) => item.pending)],
    events: [...game.events, ...violationsOf(shown.flatMap((item) => item.faults))],
  }
}

export const demoSound = (game: Game, chime: number): readonly Sound[] => {
  const bell = game.chimes[chime]
  return bell === undefined
    ? []
    : [{ x: bell.x, y: bell.y, verb: 'chime', surface: 'air', intensity: 0 }]
}

export const echoOf = (game: Game, sound: Sound): readonly (Pending | GameEvent)[] => {
  const hall = game.level.halls.find((box) => inside(box, sound))
  const result = runEchoes(echoes, 'echo_sound', {
    inside: hall !== undefined,
    echo: sound.echo === true,
    x: sound.x,
    left: hall?.x ?? sound.x,
    right: (hall?.x ?? sound.x) + (hall?.w ?? 0),
  })
  if (!result.ok) return violationsOf([faultOf('echo_sound', result.failures)])
  if (result.output === 'fades') return []
  const echo: Sound = {
    x: result.value.x,
    y: sound.y,
    verb: sound.verb,
    surface: sound.surface,
    intensity: sound.intensity,
    echo: true,
  }
  return [{ kind: 'echo', at: game.time + tunings.echoDelay, sound: echo }]
}
