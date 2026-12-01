import { resolveContacts } from './contacts'
import { createEye, stepEye } from './eyes'
import { centerOf } from './geometry'
import { alertHunter, createHunter, stepHunter, touchedByWave } from './hunters'
import { createLedges, stepLedges } from './ledges'
import { stepPebble } from './pebbles'
import { createPlayer, stepPlayer } from './player'
import { strikeCreatures } from './slaying'
import { revealAfter, ringChime, voiceOf } from './acts'
import { violationsOf } from './faults'
import { inkLife } from './sonar'
import { alertSpider, createSpider, spiderCenter, stepSpider } from './spiders'
import { emitSound, emitSounds, strikeChime } from './sounds'
import { cooledDown, steeringOf, stepAim } from './throwing'
import { tuning } from './tuning'
import type { Controls, Game, GameEvent, Level, Pending, Player, Sound } from './types'

export const createGame = (level: Level, deaths: number): Game =>
  emitSound(
    {
      level,
      time: 0,
      status: 'playing',
      statusTime: 0,
      deaths,
      player: createPlayer(level.spawn),
      hunters: level.enemies.map((spot) => createHunter(spot)),
      eyes: level.eyes.map((spot) => createEye(spot)),
      spiders: level.spiders.map((spot) => createSpider(spot)),
      ledges: createLedges(level),
      pebbles: [],
      chimes: level.chimes.map((spot) => ({ ...spot, remaining: 0, pulseTimer: 0, revealed: 0 })),
      waves: [],
      strokes: [],
      pending: [],
      exitLit: 0,
      events: violationsOf(level.faults),
    },
    { x: level.spawn.x + 9, y: level.spawn.y + 10, verb: 'tap', surface: 'air', intensity: 0 },
  )

const soundOf = (player: Player): Sound => ({
  ...centerOf(player),
  verb: 'tap',
  surface: 'air',
  intensity: 0,
})

interface Voiced {
  player: Player
  sounds: readonly Sound[]
  faults: readonly string[]
}

const pulse = (player: Player, controls: Controls, dt: number): Voiced => {
  const voice = voiceOf(
    { pulsing: controls.pulse, charging: player.charging, charge: player.charge },
    dt,
  )
  const { faults } = voice
  const released = { ...player, charging: false, charge: 0 }
  switch (voice.value.kind) {
    case 'charge': {
      return {
        player: { ...player, charging: true, charge: voice.value.charge },
        sounds: [],
        faults,
      }
    }
    case 'quiet': {
      return { player, sounds: [], faults }
    }
    case 'tap': {
      return { player: released, sounds: [soundOf(player)], faults }
    }
    case 'clap': {
      const clap: Sound = { ...soundOf(player), verb: 'clap', intensity: voice.value.intensity }
      return { player: released, sounds: [clap], faults }
    }
  }
}

const actPlayer = (game: Game, controls: Controls, dt: number): Game => {
  const aimed = stepAim(game.player, controls)
  const step = stepPlayer(
    aimed.player,
    steeringOf(aimed.player, controls),
    game.level.platforms,
    dt,
  )
  const voiced = pulse(step.player, controls, dt)
  const { player } = voiced
  const { thrown } = aimed
  const throwing = thrown !== undefined
  const rest = cooledDown(player, throwing, dt)
  const events: readonly GameEvent[] = [
    ...(step.jumped ? [{ kind: 'jump' } as const] : []),
    ...(step.flapped ? [{ kind: 'flap' } as const] : []),
    ...(step.kicked ? [{ kind: 'kick' } as const] : []),
    ...violationsOf([...aimed.faults, ...step.faults, ...voiced.faults, ...rest.faults]),
    ...(throwing ? [{ kind: 'throw' } as const] : []),
  ]
  const moved = {
    ...game,
    player: { ...player, cooldown: rest.value },
    pebbles: thrown === undefined ? game.pebbles : [...game.pebbles, thrown],
    events: [...game.events, ...events],
  }
  return emitSounds(moved, [...step.sounds, ...voiced.sounds])
}

const actPebbles = (game: Game, dt: number): Game => {
  const steps = game.pebbles.map((pebble) =>
    stepPebble(pebble, game.level.platforms, game.chimes, dt),
  )
  const moved = {
    ...game,
    pebbles: steps.flatMap((step) => (step.pebble === undefined ? [] : [step.pebble])),
    events: [...game.events, ...violationsOf(steps.flatMap((step) => step.faults))],
  }
  const struck = steps.flatMap((step) => step.struck)
  const slain = strikeCreatures(moved)
  const sounded = emitSounds(slain.game, [...steps.flatMap((step) => step.sounds), ...slain.sounds])
  return struck.reduce((current, index) => strikeChime(current, index, 'pebble'), sounded)
}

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

const settle = (game: Game, item: Pending): Game => {
  if (item.kind === 'strike') return strikeChime(game, item.chime, item.verb)
  if (item.kind === 'skitter') return skitter(game, item)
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

const actWorld = (game: Game, dt: number): Game => ({
  ...actSpiders(actHunters(game, dt), dt),
  exitLit: touchedByWave(
    centerOf(game.level.exit),
    game.waves.filter((wave) => wave.verb !== 'chime'),
    game.time,
    dt,
  )
    ? tuning.exitLitTime
    : Math.max(0, game.exitLit - dt),
  waves: game.waves.filter((wave) => (game.time - wave.born) * tuning.waveSpeed < wave.radius + 60),
  strokes: game.strokes.filter(
    (stroke) => game.time < stroke.born || inkLife(stroke, game.time) > 0,
  ),
})

export const stepGame = (game: Game, controls: Controls, dt: number): Game => {
  const fresh: Game = { ...game, time: game.time + dt, events: [] }
  if (game.status !== 'playing') return { ...fresh, statusTime: game.statusTime + dt }
  const played = actPebbles(actPlayer(fresh, controls, dt), dt)
  const acted = actLedges(actEyes(actChimes(played, dt), dt), dt)
  return resolveContacts(actWorld(actPending(acted), dt))
}
