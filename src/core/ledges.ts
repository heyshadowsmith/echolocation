import { overlaps } from './geometry'
import { tuning } from './tuning'
import type { Game, GameEvent, Ledge, Level, Platform, Player, Sound } from './types'

export const createLedges = (level: Level): readonly Ledge[] =>
  level.platforms
    .filter((platform) => platform.crumble === true)
    .map((platform) => ({ platform, state: 'whole', timer: 0 }))

const standingOn = (player: Player, platform: Platform): boolean =>
  player.grounded && overlaps({ x: player.x, y: player.y + player.h, w: player.w, h: 2 }, platform)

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

const whole = (state: Crumbling, ledge: Ledge): Crumbling => {
  if (!standingOn(state.game.player, ledge.platform)) {
    return { ...state, ledges: [...state.ledges, ledge] }
  }
  return {
    ...state,
    ledges: [...state.ledges, { ...ledge, state: 'cracking', timer: tuning.crumbleDelay }],
    sounds: [...state.sounds, crackOf(ledge.platform)],
  }
}

const cracking = (state: Crumbling, ledge: Ledge, dt: number): Crumbling => {
  const timer = ledge.timer - dt
  if (timer > 0) return { ...state, ledges: [...state.ledges, { ...ledge, timer }] }
  const { platform } = ledge
  const event: GameEvent = { kind: 'collapse', x: platform.x, y: platform.y, w: platform.w }
  const fallen = withPlatforms(
    state.game,
    state.game.level.platforms.filter((item) => item !== platform),
  )
  return {
    ...state,
    game: { ...fallen, events: [...fallen.events, event] },
    ledges: [...state.ledges, { ...ledge, state: 'fallen', timer: tuning.crumbleRespawn }],
  }
}

const fallen = (state: Crumbling, ledge: Ledge, dt: number): Crumbling => {
  const timer = ledge.timer - dt
  const blocked = overlaps(state.game.player, ledge.platform)
  if (timer > 0 || blocked) return { ...state, ledges: [...state.ledges, { ...ledge, timer }] }
  return {
    ...state,
    game: withPlatforms(state.game, [...state.game.level.platforms, ledge.platform]),
    ledges: [...state.ledges, { ...ledge, state: 'whole', timer: 0 }],
  }
}

const stepLedge = (state: Crumbling, ledge: Ledge, dt: number): Crumbling => {
  switch (ledge.state) {
    case 'whole': {
      return whole(state, ledge)
    }
    case 'cracking': {
      return cracking(state, ledge, dt)
    }
    case 'fallen': {
      return fallen(state, ledge, dt)
    }
  }
}

export const stepLedges = (game: Game, dt: number): { game: Game; sounds: readonly Sound[] } => {
  const done = game.ledges.reduce<Crumbling>((state, ledge) => stepLedge(state, ledge, dt), {
    game,
    ledges: [],
    sounds: [],
  })
  return { game: { ...done.game, ledges: done.ledges }, sounds: done.sounds }
}
