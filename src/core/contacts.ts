import { acoustics } from './acoustics'
import { runOperation, type ContactMaterial } from './contract/domain.generated'
import { eyeBox } from './eyes'
import { overlaps } from './geometry'
import { spiderBox } from './spiders'
import type { Box, Game, GameEvent } from './types'

const fallMargin = 80

const hitbox = (box: Box): Box => ({ x: box.x + 3, y: box.y + 3, w: box.w - 6, h: box.h - 4 })

export const contactOf = (game: Game): ContactMaterial | undefined => {
  const body = hitbox(game.player)
  const hazard =
    game.player.y > game.level.height + fallMargin ||
    game.level.platforms.some((platform) => platform.mat === 'hazard' && overlaps(body, platform))
  if (hazard) return 'hazard'
  if (game.eyes.some((eye) => overlaps(body, eyeBox(eye)))) return 'eye'
  if (game.spiders.some((spider) => overlaps(body, spiderBox(spider)))) return 'spider'
  const hunting = game.hunters.filter((hunter) => hunter.mode !== 'patrol')
  if (hunting.some((hunter) => overlaps(body, hitbox(hunter)))) return 'hunter'
  if (overlaps(body, game.level.exit)) return 'exit'
  return game.player.ground === 'air' ? undefined : game.player.ground
}

export const resolveContacts = (game: Game): Game => {
  const material = contactOf(game)
  if (material === undefined) return game
  const result = runOperation(acoustics, 'resolve_contact', { material })
  if (!result.ok) {
    const message = result.failures.map((failure) => failure.failure_message).join(', ')
    const event: GameEvent = { kind: 'violation', message: `resolve_contact: ${message}` }
    return { ...game, events: [...game.events, event] }
  }
  switch (result.output) {
    case 'perished': {
      const event: GameEvent = { kind: 'death', cause: result.value.cause }
      return { ...game, status: 'dead', statusTime: 0, events: [...game.events, event] }
    }
    case 'escaped': {
      const event: GameEvent = { kind: 'escape' }
      return { ...game, status: 'escaped', statusTime: 0, events: [...game.events, event] }
    }
    case 'footing': {
      return game
    }
  }
}
