import { centerOf } from './geometry'
import { burstSeeds } from './lights'
import { stepPebble } from './pebbles'
import { stepPlayer } from './player'
import { strikeCreatures } from './slaying'
import { voiceOf } from './acts'
import { runsWorld } from './fellows'
import { violationsOf } from './faults'
import { emitSounds, strikeChime } from './sounds'
import { cooledDown, steeringOf, stepAim } from './throwing'
import type { Controls, Game, GameEvent, Pebble, Player, Sound } from './types'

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
    case 'yell': {
      const yell: Sound = { ...soundOf(player), verb: 'yell', intensity: voice.value.intensity }
      return { player: released, sounds: [yell], faults }
    }
  }
}

export const actPlayer = (game: Game, controls: Controls, dt: number): Game => {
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

export const actPebbles = (game: Game, dt: number): Game => {
  const steps = game.pebbles.map((pebble) =>
    stepPebble(pebble, game.level.platforms, game.chimes, dt),
  )
  const moved = {
    ...game,
    pebbles: steps.flatMap((step) => (step.pebble === undefined ? [] : [step.pebble])),
    events: [...game.events, ...violationsOf(steps.flatMap((step) => step.faults))],
  }
  const impacts = steps.flatMap((step, index) =>
    game.pebbles[index]?.partner === true
      ? step.sounds.map((sound) => ({ ...sound, heard: true }))
      : step.sounds,
  )
  const flights = steps.map((step, index) => ({
    last: game.pebbles[index] as Pebble,
    next: step.pebble,
  }))
  if (!runsWorld(game)) return burstSeeds(emitSounds(moved, impacts), flights)
  const struck = steps.flatMap((step) => step.struck)
  const slain = strikeCreatures(moved)
  const sounded = emitSounds(slain.game, [...impacts, ...slain.sounds])
  const rung = struck.reduce((current, index) => strikeChime(current, index, 'pebble'), sounded)
  return burstSeeds(rung, flights)
}
