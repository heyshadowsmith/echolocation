import { shownShare } from '@/core/display'
import { stoneSight } from '../effects'
import type { Flare, Game, Stone } from '@/core/types'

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
  for (const stone of game.stones) {
    const sight = stoneSight(stone, game.status)
    if (sight === 'missed') drawMissed(context, stone, game.time)
    if (sight !== 'glimpsed') continue
    context.globalAlpha = shownShare(stone.revealed)
    context.fillStyle = stoneInk
    diamond(context, stone, 7 + Math.sin(game.time * 4) * 1.2)
    context.fill()
  }
}

const flareInk = '#FFF1C1'
const flameInk = '#FF8A3D'

const flame = (context: Context, flare: Flare, time: number) => {
  const flicker = Math.sin(time * 17 + flare.x) * 1.5
  const path = new Path2D()
  path.moveTo(flare.x, flare.y - 12 - flicker)
  path.quadraticCurveTo(flare.x + 7, flare.y - 2, flare.x, flare.y + 4)
  path.quadraticCurveTo(flare.x - 7, flare.y - 2, flare.x, flare.y - 12 - flicker)
  context.fillStyle = flameInk
  context.fill(path)
  context.fillStyle = flareInk
  context.fillRect(flare.x - 2, flare.y + 2, 4, 8)
}

export const drawFlares = (context: Context, game: Game) => {
  for (const flare of game.flares) {
    if (flare.taken) continue
    context.globalAlpha = Math.max(0.18, shownShare(flare.revealed))
    flame(context, flare, game.time)
  }
}
