import { acoustics } from './acoustics'
import { runOperation } from './contracts/acoustics/acoustics.generated'
import { centerOf, distance } from './geometry'
import { echoNotes } from './music'
import { violationsOf } from './faults'
import { keptStrokes, sonarStrokes, waveSpeed } from './sonar'
import { echoOf, inDark, isBell, ringBell } from './rooms'
import { wallBreaks } from './secrets'
import { spiderCenter } from './spiders'
import type { Game, GameEvent, Pending, Point, Sound, SoundVerb } from './types'

const violation = (
  operation: string,
  failures: readonly { failure_message: string }[],
): GameEvent => ({
  kind: 'violation',
  message: `${operation}: ${failures.map((failure) => failure.failure_message).join(', ')}`,
})

const arrival = (game: Game, origin: Point, target: Point): number =>
  game.time + distance(origin, target) / waveSpeed

interface Ear {
  center: Point
  alarm: (at: number, target: Point) => Pending
}

const listen = (
  game: Game,
  sound: Sound,
  radius: number,
  ear: Ear,
): readonly (Pending | GameEvent)[] => {
  const result = runOperation(acoustics, 'hear_ripple', {
    hunter_x: ear.center.x,
    hunter_y: ear.center.y,
    origin_x: sound.x,
    origin_y: sound.y,
    player_x: game.player.x,
    player_y: game.player.y,
    radius,
  })
  if (!result.ok) return [violation('hear_ripple', result.failures)]
  if (result.output === 'unheard') return []
  const target = { x: result.value.target_x, y: result.value.target_y }
  return [ear.alarm(arrival(game, sound, ear.center), target)]
}

type Listener = 'hunter' | 'spider' | 'chime'

const heeds = (sound: Sound, listener: Listener): boolean => {
  const result = runOperation(acoustics, 'heed_sound', { verb: sound.verb, listener })
  return result.ok && result.output === 'heeds'
}

const hunterAlerts = (game: Game, sound: Sound, radius: number): readonly (Pending | GameEvent)[] =>
  game.hunters.flatMap((hunter, index) =>
    listen(game, sound, radius, {
      center: centerOf(hunter),
      alarm: (at, target) => ({ kind: 'alert', at, hunter: index, target }),
    }),
  )

const spiderAlerts = (game: Game, sound: Sound, radius: number): readonly (Pending | GameEvent)[] =>
  game.spiders.flatMap((spider, index) =>
    listen(game, sound, radius, {
      center: spiderCenter(spider),
      alarm: (at, target) => ({ kind: 'skitter', at, spider: index, target }),
    }),
  )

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

const heededBy = <T>(
  sound: Sound,
  listener: Listener,
  react: (heard: Sound) => readonly T[],
): readonly T[] => (heeds(sound, listener) ? react(sound) : [])

const reactionsTo = (
  game: Game,
  sound: Sound,
  radius: number,
): readonly (Pending | GameEvent)[] => [
  ...heededBy(sound, 'hunter', (heard) => hunterAlerts(game, heard, radius)),
  ...heededBy(sound, 'spider', (heard) => spiderAlerts(game, heard, radius)),
  ...heededBy(sound, 'chime', (heard) => chimeStrikes(game, heard, radius)),
  ...wallBreaks(game, sound, { radius, at: (wall) => arrival(game, sound, wall) }),
  ...echoOf(game, sound),
]

const ripple = (game: Game, sound: Sound, radius: number): Game => {
  const emission = { x: sound.x, y: sound.y, radius, time: game.time, dark: inDark(game, sound) }
  const reactions = reactionsTo(game, sound, radius)
  const sonar = sonarStrokes(game.level.platforms, emission)
  const painted = sonar.value.map((stroke) => ({ ...stroke, verb: sound.verb }))
  const notes = echoNotes(painted, game.time, game.level.key)
  const kept = keptStrokes(game.strokes.length + painted.length)
  const event: GameEvent = {
    kind: 'sound',
    verb: sound.verb,
    x: sound.x,
    y: sound.y,
    radius,
    notes,
    source: sound,
  }
  return {
    ...game,
    waves: [...game.waves, { x: sound.x, y: sound.y, radius, born: game.time, verb: sound.verb }],
    strokes: [...game.strokes, ...painted].slice(-kept.value),
    pending: [...game.pending, ...reactions.filter((item) => isPending(item))],
    events: [
      ...game.events,
      event,
      ...reactions.filter((item) => isEvent(item)),
      ...violationsOf([...sonar.faults, ...kept.faults]),
    ],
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
  const locked = isBell(game, index)
  const result = runOperation(acoustics, 'strike_chime', { verb, locked })
  if (!result.ok)
    return { ...game, events: [...game.events, violation('strike_chime', result.failures)] }
  if (result.output === 'no_resonance') return game
  const struck = game.chimes[index]
  if (struck === undefined) return game
  const event: GameEvent = { kind: 'resonance', x: struck.x, y: struck.y }
  const rung = {
    ...game,
    chimes: game.chimes.map((chime, at) =>
      at === index ? { ...chime, remaining: result.value.duration, pulseTimer: 0 } : chime,
    ),
    events: [...game.events, event],
  }
  return locked ? ringBell(rung, index) : rung
}
