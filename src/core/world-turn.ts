import { stepEye } from './eyes'
import { centerOf } from './geometry'
import { alertHunter, stepHunter, touchedByWave } from './hunters'
import { stepLedges } from './ledges'
import { revealAfter, ringChime } from './acts'
import { violationsOf } from './faults'
import { alertSpider, spiderCenter, stepSpider } from './spiders'
import { hitWall, stepStones, stepWalls } from './secrets'
import { callStones, crackleStorms, glowStones, revealCave, stepStorms, takeStorms } from './lights'
import { emitSound, emitSounds, strikeChime } from './sounds'
import { fadeWorld } from './world'
import { readHints } from './rooms'
import { noteFooting, partnerTurn } from './together'
import { runsWorld } from './fellows'
import type { Game, GameEvent, Pending, Sound } from './types'

const actChimes = (game: Game, dt: number): Game => {
  const steps = game.chimes.map((chime) => {
    const ringing = ringChime(chime.remaining, chime.pulseTimer, dt)
    const touched = touchedByWave(chime, game.waves, game.time, dt)
    const shown = revealAfter(touched, chime.revealed, dt)
    return {
      chime: {
        ...chime,
        remaining: ringing.value.remaining,
        pulseTimer: ringing.value.pulse_timer,
        revealed: shown.value,
      },
      pulses: ringing.value.pulses,
      faults: [...ringing.faults, ...shown.faults],
    }
  })
  const pulses: readonly Sound[] = steps.flatMap((step) =>
    step.pulses
      ? [{ x: step.chime.x, y: step.chime.y, verb: 'chime', surface: 'air', intensity: 0 } as const]
      : [],
  )
  const ticked = {
    ...game,
    chimes: steps.map((step) => step.chime),
    events: [...game.events, ...violationsOf(steps.flatMap((step) => step.faults))],
  }
  return emitSounds(ticked, pulses)
}

const actEyes = (game: Game, dt: number): Game => {
  const steps = game.eyes.map((eye) => stepEye(eye, game, dt))
  const faults = violationsOf(steps.flatMap((step) => step.faults))
  return emitSounds(
    { ...game, eyes: steps.map((step) => step.eye), events: [...game.events, ...faults] },
    steps.flatMap((step) => step.sounds),
  )
}

const skitter = (game: Game, item: Extract<Pending, { kind: 'skitter' }>): Game => {
  const heard = game.spiders[item.spider]
  if (heard === undefined) return game
  const event: GameEvent = { kind: 'skitter', ...spiderCenter(heard) }
  const alerted = alertSpider(heard, item.target)
  return {
    ...game,
    spiders: game.spiders.map((spider, index) => (index === item.spider ? alerted.value : spider)),
    events: [...game.events, event, ...violationsOf(alerted.faults)],
  }
}

const settleRoom = (game: Game, item: Extract<Pending, { kind: 'echo' | 'break' }>): Game =>
  item.kind === 'echo' ? emitSound(game, item.sound) : hitWall(game, item.wall)

const settle = (game: Game, item: Pending): Game => {
  if (item.kind === 'strike') return strikeChime(game, item.chime, item.verb)
  if (item.kind === 'skitter') return skitter(game, item)
  if (item.kind !== 'alert') return settleRoom(game, item)
  const heard = game.hunters[item.hunter]
  const hunter = heard === undefined ? item.target : centerOf(heard)
  const event: GameEvent = { kind: 'alert', x: item.target.x, y: item.target.y, hunter }
  const alerted = heard === undefined ? undefined : alertHunter(heard, item.target)
  return {
    ...game,
    hunters: game.hunters.map((other, index) =>
      index === item.hunter && alerted !== undefined ? alerted.value : other,
    ),
    events: [...game.events, event, ...violationsOf(alerted?.faults ?? [])],
  }
}

const actPending = (game: Game): Game => {
  const due = game.pending.filter((item) => item.at <= game.time)
  const waiting = game.pending.filter((item) => item.at > game.time)
  return due.reduce<Game>((current, item) => settle(current, item), { ...game, pending: waiting })
}

const actHunters = (game: Game, dt: number): Game => {
  const steps = game.hunters.map((before) => {
    const step = stepHunter(before, game.waves, game.time, dt)
    const after = step.value
    const calm = before.mode === 'search' && after.mode === 'patrol'
    const calmed: readonly GameEvent[] = calm ? [{ kind: 'calm', ...centerOf(after) }] : []
    return { after, events: [...calmed, ...violationsOf(step.faults)] }
  })
  return {
    ...game,
    hunters: steps.map((step) => step.after),
    events: [...game.events, ...steps.flatMap((step) => step.events)],
  }
}

const actLedges = (game: Game, dt: number): Game => {
  const step = stepLedges(game, dt)
  return emitSounds(step.game, step.sounds)
}

const actSpiders = (game: Game, dt: number): Game => {
  const steps = game.spiders.map((spider) => stepSpider(spider, game.waves, game.time, dt))
  return {
    ...game,
    spiders: steps.map((step) => step.value),
    events: [...game.events, ...violationsOf(steps.flatMap((step) => step.faults))],
  }
}

const actWorld = (game: Game, dt: number): Game =>
  stepStorms(
    fadeWorld(stepWalls(glowStones(stepStones(actSpiders(actHunters(game, dt), dt), dt)), dt), dt),
    dt,
  )

export const worldTurn = (before: Game, dt: number): Game => {
  const game = crackleStorms(takeStorms(callStones(before, dt)), dt)
  if (!runsWorld(game)) return { ...fadeWorld(game, dt), pending: [] }
  const acted = actLedges(actEyes(actChimes(game, dt), dt), dt)
  return actWorld(actPending(acted), dt)
}

export const togetherTurn = (game: Game, dt: number): Game => {
  if (game.status === 'escaped') return game
  return partnerTurn(game.status === 'playing' ? game : worldTurn(game, dt), dt)
}

const arrived = (game: Game): Game =>
  game.status === 'escaped' ? { ...game, status: 'home' } : game

export const finishTurn = (resolved: Game, dt: number): Game => {
  const footed = readHints(noteFooting(resolved))
  if (footed.party !== undefined) return togetherTurn(arrived(footed), dt)
  return footed.status === 'escaped' ? revealCave(footed) : footed
}
