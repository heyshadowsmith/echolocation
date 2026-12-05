import { acoustics } from './acoustics'
import { runOperation, type ContactMaterial } from './contracts/acoustics/acoustics.generated'
import { runOperation as runCreatures } from './contracts/creatures/creatures.generated'
import { creatures } from './creatures'
import { eyeBox } from './eyes'
import { faultOf, violationsOf, type Judged } from './faults'
import { overlaps } from './geometry'
import { spiderBox } from './spiders'
import { stompCreatures } from './stomping'
import type { Box, Game, GameEvent } from './types'

const fallMargin = 80

const hitbox = (box: Box): Box => ({ x: box.x + 3, y: box.y + 3, w: box.w - 6, h: box.h - 4 })

interface Touch {
  creature: 'hunter' | 'eye' | 'nest' | 'hatchling' | 'spider'
  mode?: 'patrol' | 'charge' | 'search'
}

const materialOf = (creature: Touch['creature']): ContactMaterial =>
  creature === 'hunter' || creature === 'spider' ? creature : 'eye'

const touchesOf = (game: Game, body: Box): readonly Touch[] => [
  ...game.eyes.flatMap<Touch>((eye) =>
    overlaps(body, eyeBox(eye)) ? [{ creature: eye.kind }] : [],
  ),
  ...game.spiders.flatMap<Touch>((spider) =>
    overlaps(body, spiderBox(spider)) ? [{ creature: 'spider' }] : [],
  ),
  ...game.hunters.flatMap<Touch>((hunter) =>
    overlaps(body, hitbox(hunter)) ? [{ creature: 'hunter', mode: hunter.mode }] : [],
  ),
]

const threatOf = (game: Game, body: Box): Judged<ContactMaterial | undefined> =>
  touchesOf(game, body).reduce<Judged<ContactMaterial | undefined>>(
    (found, touch) => {
      if (found.value !== undefined) return found
      const result = runCreatures(creatures, 'touch_creature', touch)
      if (!result.ok) {
        return { ...found, faults: [...found.faults, faultOf('touch_creature', result.failures)] }
      }
      return result.output === 'deadly' ? { ...found, value: materialOf(touch.creature) } : found
    },
    { value: undefined, faults: [] },
  )

export const contactOf = (game: Game): Judged<ContactMaterial | undefined> => {
  const body = hitbox(game.player)
  const hazard =
    game.player.y > game.level.height + fallMargin ||
    game.level.platforms.some((platform) => platform.mat === 'hazard' && overlaps(body, platform))
  if (hazard) return { value: 'hazard', faults: [] }
  const threat = threatOf(game, body)
  if (threat.value !== undefined) return threat
  if (overlaps(body, game.level.exit)) return { value: 'exit', faults: threat.faults }
  const ground = game.player.ground === 'air' ? undefined : game.player.ground
  return { value: ground, faults: threat.faults }
}

export const resolveContacts = (before: Game): Game => {
  const judged = stompCreatures(before)
  const contact = contactOf(judged)
  const game =
    contact.faults.length === 0
      ? judged
      : { ...judged, events: [...judged.events, ...violationsOf(contact.faults)] }
  const material = contact.value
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
