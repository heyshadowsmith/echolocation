import type { Game, Hint } from '@/core/types'

export interface SessionView {
  mode: 'descent' | 'random' | 'tutorial'
  depth: number
  seed: number
  name: string
  deaths: number
  status: Game['status'] | 'won'
  violations: number
  stones: { found: number; total: number }
  flares: number
  hint: Hint | undefined
}

interface Route {
  mode: SessionView['mode']
  depth: number
  seed: number
  won: boolean
  violations: number
}

export const viewOf = (route: Route, game: Game): SessionView => ({
  mode: route.mode,
  depth: route.depth,
  seed: route.seed,
  name: game.level.name,
  deaths: game.deaths,
  status: route.won ? 'won' : game.status,
  violations: route.violations,
  stones: {
    found: game.stones.filter((stone) => stone.found).length,
    total: game.stones.length,
  },
  flares: game.flares.filter((flare) => flare.taken).length,
  hint: game.hint,
})
