import { runOperation } from './contracts/echoes/echoes.generated'
import { Arguments } from './echoes.numbers'
import { echoes } from './echoes'
import { faultOf, violationsOf, type Judged } from './faults'
import { centerOf } from './geometry'
import { touchedByWave } from './hunters'
import { inkLife } from './sonar'
import type { Game, Wave } from './types'

export const exitGlowTime = Arguments.outputs.light_exit.glow.glows_after_a_wave.seconds

const glowOf = (game: Game, dt: number): Judged<number> => {
  const touched = touchedByWave(
    centerOf(game.level.exit),
    game.waves.filter((wave) => wave.verb !== 'chime'),
    game.time,
    dt,
  )
  const result = runOperation(echoes, 'light_exit', { touched, lit: game.exitLit, dt })
  return result.ok
    ? { value: result.value.lit, faults: [] }
    : { value: game.exitLit, faults: [faultOf('light_exit', result.failures)] }
}

const spreads = (wave: Wave, time: number): Judged<boolean> => {
  const result = runOperation(echoes, 'fade_wave', { age: time - wave.born, radius: wave.radius })
  return result.ok
    ? { value: result.output === 'spreading', faults: [] }
    : { value: false, faults: [faultOf('fade_wave', result.failures)] }
}

export const fadeWorld = (game: Game, dt: number): Game => {
  const glow = glowOf(game, dt)
  const waves = game.waves.map((wave) => ({ wave, spread: spreads(wave, game.time) }))
  const faults = [...glow.faults, ...waves.flatMap((item) => item.spread.faults)]
  return {
    ...game,
    exitLit: glow.value,
    waves: waves.filter((item) => item.spread.value).map((item) => item.wave),
    strokes: game.strokes.filter(
      (stroke) => game.time < stroke.born || inkLife(stroke, game.time) > 0,
    ),
    events: [...game.events, ...violationsOf(faults)],
  }
}
