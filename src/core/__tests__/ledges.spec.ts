import { describe, expect, it } from 'vitest'
import { createGame } from '../game'
import type { Game, GameEvent, Level, Platform } from '../types'
import { collect, eventKinds, idle, quietRoom, run } from './fixtures'

const shaky: Platform = { x: 60, y: 300, w: 120, h: 18, mat: 'stone', crumble: true }
const level: Level = {
  ...quietRoom,
  spawn: { x: 100, y: 260 },
  platforms: [...quietRoom.platforms, shaky],
}

const standing = (): Game => run(createGame(level, 0), idle, 20)

const cracks = (game: Game) =>
  game.events.filter(
    (event): event is Extract<GameEvent, { kind: 'sound' }> =>
      event.kind === 'sound' && event.verb === 'crack',
  )

describe('a crumbling ledge', () => {
  it('cracks with a warning sound when the player lands on it', () => {
    const game = run(createGame(level, 0), idle, 1)
    const landed = Array.from({ length: 20 }).reduce<{ game: Game; radii: number[] }>(
      (state) => {
        const next = run(state.game, idle, 1)
        return { game: next, radii: [...state.radii, ...cracks(next).map((event) => event.radius)] }
      },
      { game, radii: [] },
    )
    expect([landed.radii, landed.game.ledges[0]?.state]).toStrictEqual([[160], 'cracking'])
  })

  it('collapses a moment later, and the player falls', () => {
    const kinds = collect(standing(), idle, 40)
    const fallen = run(standing(), idle, 60)
    expect([kinds.includes('collapse'), fallen.level.platforms.includes(shaky)]).toStrictEqual([
      true,
      false,
    ])
    expect(fallen.player.y).toBeGreaterThan(300)
  })

  it('comes back after a while', () => {
    const back = run(standing(), idle, 60 * 5)
    expect([back.ledges[0]?.state, back.level.platforms.includes(shaky)]).toStrictEqual([
      'whole',
      true,
    ])
  })

  it('waits to come back while the player is where it was', () => {
    const fallen = run(standing(), idle, 40)
    const inside = { ...fallen, player: { ...fallen.player, x: 100, y: 295, vy: 0 } }
    const waiting = {
      ...inside,
      ledges: inside.ledges.map((ledge) => ({ ...ledge, timer: 0.001 })),
    }
    const after = run({ ...waiting, player: { ...waiting.player, y: 295 } }, idle, 1)
    expect(after.ledges[0]?.state).toBe('fallen')
  })
})

describe('the cavern contract for ledges', () => {
  it('reports a ledge that breaks the contract, and keeps it as it was', () => {
    const game = createGame(level, 0)
    const odd = {
      ...game,
      ledges: game.ledges.map((ledge) => ({ ...ledge, state: 'melted' as 'whole' })),
    }
    const after = run(odd, idle, 1)
    expect([eventKinds(after).includes('violation'), after.ledges[0]?.state]).toStrictEqual([
      true,
      'melted',
    ])
  })
})
