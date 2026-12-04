import { shownShare } from '@/core/display'
import { stoneSight } from '../effects'
import { handOf } from '@/core/pebbles'
import type { Game, Point, Stone } from '@/core/types'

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

const shellInk = '#1B1D22'
export const crackInk = '#8FD4FF'

export const drawSeed = (context: Context, at: Point, time: number) => {
  const shell = new Path2D()
  shell.moveTo(at.x, at.y - 9)
  shell.lineTo(at.x + 7, at.y - 4)
  shell.lineTo(at.x + 7, at.y + 4)
  shell.lineTo(at.x, at.y + 7)
  shell.lineTo(at.x - 7, at.y + 4)
  shell.lineTo(at.x - 6, at.y - 5)
  shell.closePath()
  context.fillStyle = shellInk
  context.fill(shell)
  const crack = new Path2D()
  crack.moveTo(at.x - 4, at.y - 5)
  crack.lineTo(at.x, at.y - 1)
  crack.lineTo(at.x + 3, at.y - 3)
  crack.lineTo(at.x + 5, at.y + 3)
  crack.moveTo(at.x, at.y - 1)
  crack.lineTo(at.x - 2, at.y + 5)
  const flicker = 0.55 + 0.45 * Math.abs(Math.sin(time * 11 + at.x))
  const alpha = context.globalAlpha
  context.globalAlpha = alpha * flicker
  context.strokeStyle = crackInk
  context.lineWidth = 1.4
  context.stroke(crack)
  context.globalAlpha = alpha
}

export const drawStorms = (context: Context, game: Game) => {
  for (const storm of game.storms) {
    if (storm.state === 'lying') {
      context.globalAlpha = Math.max(0.18, shownShare(storm.revealed))
      drawSeed(context, storm, game.time)
    }
    if (storm.state === 'held' && game.player.holding && game.status === 'playing') {
      context.globalAlpha = 1
      drawSeed(context, handOf(game.player), game.time)
    }
  }
  context.globalAlpha = 1
}
