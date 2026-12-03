import type { Piece } from './chunks'
import type { Platform } from './types'

export type Theme = 'stone' | 'overgrown' | 'crystal'

const overgrow = (piece: Piece): Piece => {
  const grown = new Map(
    piece.path
      .filter((platform) => platform.mat === 'stone')
      .map((platform) => [platform, { ...platform, mat: 'moss' as const }]),
  )
  const swap = (platform: Platform): Platform => grown.get(platform) ?? platform
  return { ...piece, platforms: piece.platforms.map(swap), path: piece.path.map(swap) }
}

const veinOf = (piece: Piece): Platform => {
  const floor = piece.path[0] as Platform
  const top = Math.min(...piece.path.map((platform) => platform.y))
  return { x: floor.x + 40, y: Math.max(60, top - 270), w: 120, h: 14, mat: 'crystal' }
}

export const dress = (piece: Piece, theme: Theme, calm: boolean): Piece => {
  if (theme === 'overgrown') return calm ? overgrow(piece) : piece
  return theme === 'crystal' ? { ...piece, platforms: [...piece.platforms, veinOf(piece)] } : piece
}
