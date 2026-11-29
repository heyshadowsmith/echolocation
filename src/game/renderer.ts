import { inkOf } from '@/core/ink'
import { inkAlpha, inkJitter, inkLife } from '@/core/sonar'
import { tuning } from '@/core/tuning'
import type { Game, Hunter, Stroke } from '@/core/types'
import type { Camera } from './camera'

type Context = CanvasRenderingContext2D

const voidColor = '#050505'
const compassPeriod = 2.4

const circle = (x: number, y: number, radius: number): Path2D => {
  const path = new Path2D()
  path.arc(x, y, radius, 0, Math.PI * 2)
  return path
}

const drawStroke = (context: Context, stroke: Stroke, time: number) => {
  const life = inkLife(stroke, time)
  if (life <= 0) return
  const jitter = inkJitter(stroke, life, time)
  const path = new Path2D()
  path.moveTo(stroke.x1 + jitter * 0.6, stroke.y1 + jitter)
  path.lineTo(stroke.x2 - jitter * 0.4, stroke.y2 + jitter * 0.8)
  context.globalAlpha = inkAlpha(life)
  context.strokeStyle = inkOf(stroke.mat).color
  context.lineWidth = stroke.mat === 'moss' ? 2.5 : 2
  context.stroke(path)
}

const drawWaves = (context: Context, game: Game) => {
  context.lineWidth = 1.5
  for (const wave of game.waves) {
    const front = (game.time - wave.born) * tuning.waveSpeed
    if (front > wave.radius) continue
    context.globalAlpha = 0.18 * (1 - front / wave.radius)
    context.strokeStyle = inkOf(wave.verb === 'chime' ? 'chime' : 'stone').color
    context.stroke(circle(wave.x, wave.y, front))
  }
}

const drawExit = (context: Context, game: Game) => {
  const { exit } = game.level
  const phase = (game.time % compassPeriod) / compassPeriod
  context.strokeStyle = inkOf('exit').color
  context.lineWidth = 1.5
  context.globalAlpha = 0.35 * (1 - phase)
  context.stroke(circle(exit.x + exit.w / 2, exit.y + exit.h / 2, 20 + phase * 140))
  context.globalAlpha = 0.15 + 0.85 * (game.exitLit / tuning.exitLitTime)
  context.lineWidth = 3
  context.strokeRect(exit.x, exit.y, exit.w, exit.h)
}

const drawChimes = (context: Context, game: Game) => {
  for (const chime of game.chimes) {
    const ringing = chime.remaining > 0
    const seen = Math.max(chime.revealed / tuning.hunterRevealTime, ringing ? 1 : 0)
    if (seen <= 0) continue
    const shake = ringing ? Math.sin(game.time * 20) * 2 : 0
    const path = circle(chime.x, chime.y, chime.radius + shake)
    path.moveTo(chime.x, chime.y - chime.radius)
    path.lineTo(chime.x, chime.y - chime.radius - 40)
    context.globalAlpha = seen
    context.strokeStyle = inkOf('chime').color
    context.lineWidth = ringing ? 3 : 2
    context.stroke(path)
  }
}

const hunterOutline = (hunter: Hunter, time: number): Path2D => {
  const alert = hunter.mode !== 'patrol'
  const spikes = 7
  const path = new Path2D()
  path.moveTo(hunter.x, hunter.y + hunter.h)
  for (let index = 0; index <= spikes; index += 1) {
    const shake = alert ? Math.sin(time * 50 + index) * 2 : 0
    path.lineTo(hunter.x + (index / spikes) * hunter.w, hunter.y + (index % 2) * 10 + shake)
  }
  path.lineTo(hunter.x + hunter.w, hunter.y + hunter.h)
  path.closePath()
  return path
}

const drawHunter = (context: Context, hunter: Hunter, time: number) => {
  const alert = hunter.mode !== 'patrol'
  const seen = alert ? 1 : hunter.revealed / tuning.hunterRevealTime
  if (seen <= 0) return
  context.globalAlpha = seen
  context.strokeStyle = inkOf(alert ? 'hazard' : 'stone').color
  context.lineWidth = 2
  context.stroke(hunterOutline(hunter, time))
}

const drawPlayer = (context: Context, game: Game) => {
  const { player } = game
  context.globalAlpha = game.status === 'dead' ? 0.3 : 0.9
  context.strokeStyle = inkOf('stone').color
  context.lineWidth = 2
  context.strokeRect(player.x + 2, player.y + 2, player.w - 4, player.h - 4)
  if (!player.charging) return
  const charge = Math.min(1, player.charge / (tuning.tapTime + tuning.fullCharge))
  context.globalAlpha = 0.25 + charge * 0.5
  context.stroke(circle(player.x + player.w / 2, player.y + player.h / 2, 16 + charge * 26))
}

const drawPebbles = (context: Context, game: Game) => {
  context.globalAlpha = 0.7
  context.fillStyle = inkOf('stone').color
  for (const pebble of game.pebbles) context.fillRect(pebble.x - 2, pebble.y - 2, 4, 4)
}

export const render = (context: Context, game: Game, camera: Camera) => {
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = 1
  context.fillStyle = voidColor
  context.fillRect(0, 0, camera.width, camera.height)
  context.setTransform(
    camera.scale,
    0,
    0,
    camera.scale,
    -camera.x * camera.scale,
    -camera.y * camera.scale,
  )
  context.lineCap = 'round'
  drawWaves(context, game)
  for (const stroke of game.strokes) drawStroke(context, stroke, game.time)
  drawExit(context, game)
  drawChimes(context, game)
  for (const hunter of game.hunters) drawHunter(context, hunter, game.time)
  drawPebbles(context, game)
  drawPlayer(context, game)
  context.globalAlpha = 1
}
