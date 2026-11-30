import { acoustics } from './acoustics'
import { runOperation } from './contract/domain.generated'
import { centerOf, distance } from './geometry'
import { echoNotes } from './music'
import { sonarStrokes } from './sonar'
import { tuning } from './tuning'
import type { Game, GameEvent, Pending, Point, Sound, SoundVerb } from './types'

const violation = (
  operation: string,
  failures: readonly { failure_message: string }[],
): GameEvent => ({
  kind: 'violation',
  message: `${operation}: ${failures.map((failure) => failure.failure_message).join(', ')}`,
})

const arrival = (game: Game, origin: Point, target: Point): number =>
  game.time + distance(origin, target) / tuning.waveSpeed

const hunterAlerts = (game: Game, sound: Sound, radius: number): readonly (Pending | GameEvent)[] =>
  game.hunters.flatMap<Pending | GameEvent>((hunter, index) => {
    const center = centerOf(hunter)
    const result = runOperation(acoustics, 'hear_ripple', {
      hunter_x: center.x,
      hunter_y: center.y,
      origin_x: sound.x,
      origin_y: sound.y,
      player_x: game.player.x,
      player_y: game.player.y,
      radius,
    })
    if (!result.ok) return [violation('hear_ripple', result.failures)]
    if (result.output === 'unheard') return []
    const target = { x: result.value.target_x, y: result.value.target_y }
    return [{ kind: 'alert', at: arrival(game, sound, center), hunter: index, target } as const]
  })

const chimeStrikes = (game: Game, sound: Sound, radius: number): readonly Pending[] =>
  game.chimes.flatMap((chime, index) =>
    distance(chime, sound) <= radius + chime.radius
      ? [
          {
            kind: 'strike',
            at: arrival(game, sound, chime),
            chime: index,
            verb: sound.verb,
          } as const,
        ]
      : [],
  )

const isPending = (item: Pending | GameEvent): item is Pending => 'at' in item

const isEvent = (item: Pending | GameEvent): item is GameEvent => !('at' in item)

const ripple = (game: Game, sound: Sound, radius: number): Game => {
  const emission = { x: sound.x, y: sound.y, radius, time: game.time }
  const reactions =
    sound.verb === 'roll'
      ? []
      : [...hunterAlerts(game, sound, radius), ...chimeStrikes(game, sound, radius)]
  const painted = sonarStrokes(game.level.platforms, emission)
  const notes = echoNotes(painted, game.time, game.level.key)
  const event: GameEvent = {
    kind: 'sound',
    verb: sound.verb,
    x: sound.x,
    y: sound.y,
    radius,
    notes,
  }
  return {
    ...game,
    waves: [...game.waves, { x: sound.x, y: sound.y, radius, born: game.time, verb: sound.verb }],
    strokes: [...game.strokes, ...painted].slice(-tuning.maxStrokes),
    pending: [...game.pending, ...reactions.filter((item) => isPending(item))],
    events: [...game.events, event, ...reactions.filter((item) => isEvent(item))],
  }
}

export const emitSound = (game: Game, sound: Sound): Game => {
  const result = runOperation(acoustics, 'emit_sound', {
    verb: sound.verb,
    surface: sound.surface,
    intensity: sound.intensity,
  })
  if (!result.ok)
    return { ...game, events: [...game.events, violation('emit_sound', result.failures)] }
  if (result.output === 'silence') {
    const event: GameEvent = { kind: 'silenced', verb: sound.verb, x: sound.x, y: sound.y }
    return { ...game, events: [...game.events, event] }
  }
  return ripple(game, sound, result.value.radius)
}

export const emitSounds = (game: Game, sounds: readonly Sound[]): Game =>
  sounds.reduce((current, sound) => emitSound(current, sound), game)

export const strikeChime = (game: Game, index: number, verb: SoundVerb): Game => {
  const result = runOperation(acoustics, 'strike_chime', { verb })
  if (!result.ok)
    return { ...game, events: [...game.events, violation('strike_chime', result.failures)] }
  if (result.output === 'no_resonance') return game
  const struck = game.chimes[index]
  if (struck === undefined) return game
  const event: GameEvent = { kind: 'resonance', x: struck.x, y: struck.y }
  return {
    ...game,
    chimes: game.chimes.map((chime, at) =>
      at === index ? { ...chime, remaining: result.value.duration, pulseTimer: 0 } : chime,
    ),
    events: [...game.events, event],
  }
}
