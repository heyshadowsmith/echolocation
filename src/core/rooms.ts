import { runOperation as runEchoes } from './contracts/echoes/echoes.generated'
import { echoes } from './echoes'
import { tunings } from './echoes.tunings'
import { faultOf, violationsOf } from './faults'
import type { Box, Game, GameEvent, Pending, Point, Sound } from './types'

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
  return [{ kind: 'echo', at: game.time + tunings.echoDelay, sound: echo }]
}
