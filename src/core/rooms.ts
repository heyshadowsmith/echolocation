import { runOperation as runCavern } from './contracts/cavern/cavern.generated'
import { runOperation as runEchoes } from './contracts/echoes/echoes.generated'
import { cavern } from './cavern'
import { echoes } from './echoes'
import { faultOf, violationsOf } from './faults'
import type { Box, Game, GameEvent, Hint, Pending, Point, Sound } from './types'

const inside = (box: Box, point: Point): boolean =>
  point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h

export const inDark = (game: Game, point: Point): boolean =>
  game.level.darks.some((box) => inside(box, point))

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
  return [{ kind: 'echo', at: game.time + result.value.delay, sound: echo }]
}

const shows = (game: Game, hint: Hint): { shown: boolean; faults: readonly string[] } => {
  const result = runCavern(cavern, 'read_hint', {
    x: game.player.x + game.player.w / 2,
    y: game.player.y + game.player.h / 2,
    left: hint.x,
    top: hint.y,
    right: hint.x + hint.w,
    bottom: hint.y + hint.h,
  })
  return result.ok
    ? { shown: result.output === 'shown', faults: [] }
    : { shown: false, faults: [faultOf('read_hint', result.failures)] }
}

export const readHints = (game: Game): Game => {
  const read = (game.level.hints ?? []).map((hint) => ({ hint, ...shows(game, hint) }))
  return {
    ...game,
    hint: read.find((item) => item.shown)?.hint,
    events: [...game.events, ...violationsOf(read.flatMap((item) => item.faults))],
  }
}
