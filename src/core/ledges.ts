import { overlaps } from './geometry'
import { cavern } from './cavern'
import { runOperation } from './contracts/cavern/cavern.generated'
import { faultOf } from './faults'
import { bodyOfPose } from './player'
import type { Game, GameEvent, Ledge, Level, Platform, Player, Sound } from './types'

export const createLedges = (level: Level): readonly Ledge[] =>
  level.platforms
    .filter((platform) => platform.crumble === true)
    .map((platform) => ({ platform, state: 'whole', timer: 0 }))

const standingOn = (player: Player, platform: Platform): boolean =>
  player.grounded && overlaps({ x: player.x, y: player.y + player.h, w: player.w, h: 2 }, platform)

export const bodiesOf = (game: Game): readonly Player[] => {
  const partner = game.party?.partner
  const pose = partner?.present === true ? partner.pose : undefined
  return [
    ...(game.status === 'playing' ? [game.player] : []),
    ...(pose !== undefined && pose.alive && !pose.home ? [bodyOfPose(pose)] : []),
  ]
}

const crackOf = (platform: Platform): Sound => ({
  x: platform.x + platform.w / 2,
  y: platform.y,
  verb: 'crack',
  surface: 'stone',
  intensity: 0,
})

interface Crumbling {
  game: Game
  ledges: readonly Ledge[]
  sounds: readonly Sound[]
}

const withPlatforms = (game: Game, platforms: readonly Platform[]): Game => ({
  ...game,
  level: { ...game.level, platforms },
})

const removed = (state: Crumbling, platform: Platform): Game => {
  const event: GameEvent = { kind: 'collapse', x: platform.x, y: platform.y, w: platform.w }
  const fallen = withPlatforms(
    state.game,
    state.game.level.platforms.filter((item) => item !== platform),
  )
  return { ...fallen, events: [...fallen.events, event] }
}

const settle = (
  state: Crumbling,
  platform: Platform,
  next: { collapsed: boolean; restored: boolean },
): Game => {
  if (next.collapsed) return removed(state, platform)
  if (next.restored) return withPlatforms(state.game, [...state.game.level.platforms, platform])
  return state.game
}

const stepLedge = (state: Crumbling, ledge: Ledge, dt: number): Crumbling => {
  const { platform } = ledge
  const result = runOperation(cavern, 'crumble_ledge', {
    state: ledge.state,
    standing: bodiesOf(state.game).some((body) => standingOn(body, platform)),
    blocked: bodiesOf(state.game).some((body) => overlaps(body, platform)),
    timer: ledge.timer,
    dt,
  })
  if (!result.ok) {
    const fault: GameEvent = {
      kind: 'violation',
      message: faultOf('crumble_ledge', result.failures),
    }
    return {
      ...state,
      game: { ...state.game, events: [...state.game.events, fault] },
      ledges: [...state.ledges, ledge],
    }
  }
  const next = result.value
  const moved: Ledge = { ...ledge, state: next.state, timer: next.timer }
  const sounds = next.cracked ? [...state.sounds, crackOf(platform)] : state.sounds
  return { game: settle(state, platform, next), ledges: [...state.ledges, moved], sounds }
}

export const stepLedges = (game: Game, dt: number): { game: Game; sounds: readonly Sound[] } => {
  const done = game.ledges.reduce<Crumbling>((state, ledge) => stepLedge(state, ledge, dt), {
    game,
    ledges: [],
    sounds: [],
  })
  return { game: { ...done.game, ledges: done.ledges }, sounds: done.sounds }
}
