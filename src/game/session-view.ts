import type { Game } from '@/core/types'

export interface SessionView {
  mode: 'descent' | 'random'
  depth: number
  seed: number
  name: string
  deaths: number
  status: Game['status'] | 'won'
  violations: number
  stones: { found: number; total: number }
  flares: number
}
