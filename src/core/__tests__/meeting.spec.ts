import { describe, expect, it } from 'vitest'
import { joinParty, nameFrom, partnerTurn, placeWanderer, poseOf } from '../together'
import type { Game, GameEvent, PartnerPose } from '../types'
import { room, settled } from './fixtures'

const dt = 1 / 60
const base = settled({ ...room, enemies: [] })
const host = joinParty(base, true)
const pose: PartnerPose = { ...poseOf(base), x: 300, y: 470 }
const faultsOf = (game: Game) =>
  game.events
    .filter(
      (event): event is Extract<GameEvent, { kind: 'violation' }> => event.kind === 'violation',
    )
    .map((event) => event.message.split(':', 1)[0])

describe('names', () => {
  it('keeps a typed name without its spaces, and knows no name', () => {
    expect([
      nameFrom('  Ada  ').value,
      nameFrom('').value,
      nameFrom('Ada Lovelaces').value,
    ]).toStrictEqual(['Ada', undefined, undefined])
  })

  it('reports a name that is not text', () => {
    const odd = { trim: () => 5 } as unknown as string
    expect(nameFrom(odd).faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual([
      'check_name',
    ])
  })
})

describe('footing', () => {
  it('keeps the last place where the wanderer stood, and sends it with the pose', () => {
    const stood = partnerTurn(host, dt)
    const jumped = partnerTurn(
      { ...stood, player: { ...stood.player, grounded: false, x: 999 } },
      dt,
    )
    expect([stood.party?.footing, jumped.party?.footing, poseOf(jumped).footing]).toStrictEqual([
      { x: host.player.x, y: host.player.y },
      { x: host.player.x, y: host.player.y },
      { x: host.player.x, y: host.player.y },
    ])
  })

  it('keeps no footing for a game that is not shared', () => {
    expect(partnerTurn(base, dt).party).toBeUndefined()
  })

  it('reports a wanderer that is in no place', () => {
    const lost = { ...host, player: { ...host.player, x: 'far' as unknown as number } }
    expect(faultsOf(partnerTurn(lost, dt))).toStrictEqual(['note_footing'])
  })

  it('brings a wanderer back at the footing of its partner, or else at the start', () => {
    const start = { x: 80, y: 330 }
    const partner = { pose: { ...pose, footing: { x: 600, y: 240 } }, present: true }
    expect([
      placeWanderer(start, partner).value,
      placeWanderer(start, { ...partner, present: false }).value,
      placeWanderer(start, undefined).value,
    ]).toStrictEqual([{ x: 600, y: 240 }, start, start])
  })

  it('reports a start that is in no place', () => {
    const start = { x: 'far' as unknown as number, y: 330 }
    expect(
      placeWanderer(start, undefined).faults.map((fault) => fault.split(':', 1)[0]),
    ).toStrictEqual(['place_wanderer'])
  })
})
