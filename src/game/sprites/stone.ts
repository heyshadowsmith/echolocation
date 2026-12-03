import { shownShare } from '@/core/display'
import type { Game, Stone } from '@/core/types'

type Context = CanvasRenderingContext2D

const stoneInk = '#FFD166'

const diamond = (context: Context, stone: Stone, size: number) => {
  context.beginPath()
  context.moveTo(stone.x, stone.y - size)
  context.lineTo(stone.x + size * 0.7, stone.y)
  context.lineTo(stone.x, stone.y + size)
  context.lineTo(stone.x - size * 0.7, stone.y)
  context.closePath()
}

const drawMissed = (context: Context, stone: Stone, time: number) => {
  context.globalAlpha = 0.6 + Math.sin(time * 3) * 0.25
  context.strokeStyle = stoneInk
  context.lineWidth = 2
  context.beginPath()
  context.arc(stone.x, stone.y, 22, 0, Math.PI * 2)
  context.stroke()
  diamond(context, stone, 7)
  context.stroke()
}

export const drawStones = (context: Context, game: Game) => {
  const ended = game.status === 'escaped' || game.status === 'home'
  for (const stone of game.stones) {
    if (stone.found) continue
    if (ended) {
      drawMissed(context, stone, game.time)
      continue
    }
    const seen = shownShare(stone.revealed)
    if (seen <= 0) continue
    context.globalAlpha = seen
    context.fillStyle = stoneInk
    diamond(context, stone, 7 + Math.sin(game.time * 4) * 1.2)
    context.fill()
  }
}
