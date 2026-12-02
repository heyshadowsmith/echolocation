import { runOperation } from './contracts/echoes/echoes.generated'
import { tunings } from './echoes.tunings'
import { echoes } from './echoes'
import { faultOf, violationsOf, type Judged } from './faults'
import { centerOf } from './geometry'
import { touchedByWave } from './hunters'
import { inkLife } from './sonar'
import type { Game, Wave } from './types'

export const exitGlowTime = tunings.exitGlow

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
  const result = runOperation(echoes, 'fade_wave', {
    front: Math.max(0, time - wave.born) * tunings.waveSpeed,
    radius: wave.radius,
    margin: tunings.waveMargin,
  })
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
