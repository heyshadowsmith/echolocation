import { describe, expect, it } from 'vitest'
import { contactOf, resolveContacts } from '../contacts'
import { createEye } from '../eyes'
import type { Game, SoundSurface } from '../types'
import { eventKinds, room, settled } from './fixtures'

const game = settled({ ...room, enemies: [] })

const at = (x: number, y: number): Game => ({
  ...game,
  events: [],
  player: { ...game.player, x, y },
})

describe('contactOf', () => {
  it('finds the stone under the player', () => {
    expect(contactOf(game).value).toBe('stone')
  })

  it('finds nothing in the air', () => {
    expect(contactOf({ ...game, player: { ...game.player, ground: 'air' } }).value).toBeUndefined()
  })

  it('finds a hazard', () => {
    expect(contactOf(at(650, 570)).value).toBe('hazard')
  })

  it('finds a fall out of the cavern', () => {
    expect(contactOf(at(650, 700)).value).toBe('hazard')
  })

  it('finds a hunter that hunts', () => {
    const hunted = settled(room)
    const hunters = hunted.hunters.map((hunter) => ({ ...hunter, mode: 'charge' as const }))
    const x = hunters[0]?.x ?? 0
    expect(contactOf({ ...hunted, hunters, player: { ...hunted.player, x, y: 465 } }).value).toBe(
      'hunter',
    )
  })

  it('lets the player walk through a hunter on patrol, which does not notice', () => {
    const hunted = settled(room)
    const x = hunted.hunters[0]?.x ?? 0
    expect(contactOf({ ...hunted, player: { ...hunted.player, x, y: 465 } }).value).toBe('stone')
  })

  it('finds a rolling eye', () => {
    const eyed = { ...game, eyes: [createEye({ x: 120, y: 488, minX: 40, maxX: 400 })] }
    expect(contactOf({ ...eyed, player: { ...eyed.player, x: 110, y: 470 } }).value).toBe('eye')
  })

  it('names the first creature when the player touches two at once', () => {
    const eyes = [
      createEye({ x: 120, y: 488, minX: 40, maxX: 400 }),
      createEye({ x: 125, y: 488, minX: 40, maxX: 400 }),
    ]
    expect(contactOf({ ...game, eyes, player: { ...game.player, x: 110, y: 470 } }).value).toBe(
      'eye',
    )
  })

  it('finds the exit', () => {
    expect(contactOf(at(910, 450)).value).toBe('exit')
  })
})

describe('resolveContacts', () => {
  it('keeps the player safe on stone', () => {
    expect(resolveContacts(game)).toBe(game)
  })

  it('keeps the player in the air', () => {
    const air = { ...game, player: { ...game.player, ground: 'air' as const } }
    expect(resolveContacts(air)).toBe(air)
  })

  it('kills the player on a hazard', () => {
    const next = resolveContacts(at(650, 570))
    expect([next.status, next.events]).toStrictEqual(['dead', [{ kind: 'death', cause: 'hazard' }]])
  })

  it('lets the player escape at the exit', () => {
    const next = resolveContacts(at(910, 450))
    expect([next.status, eventKinds(next)]).toStrictEqual(['escaped', ['escape']])
  })

  it('reports a contact that breaks the contract', () => {
    const odd = { ...game, events: [], player: { ...game.player, ground: 'lava' as SoundSurface } }
    expect(eventKinds(resolveContacts(odd))).toStrictEqual(['violation'])
  })
})
