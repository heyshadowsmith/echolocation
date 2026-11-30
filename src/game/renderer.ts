import { pebblePath } from '@/core/throwing'
import { tuning } from '@/core/tuning'
import type { Game, Hunter } from '@/core/types'
import type { Camera } from './camera'
import { drawInk } from './ink-layer'
import { createOverlays } from './overlays'
import { drawEye } from './sprites/eye'
import { drawHunter } from './sprites/hunter'
import { drawPlayer } from './sprites/player'
import type { Style } from './styles'
import { drawWaves } from './waves-layer'

type Context = CanvasRenderingContext2D

export interface Frame {
  camera: Camera
  landedAt: number
  style: Style
}

const compassPeriod = 2.4
const overlays = createOverlays()

const circle = (x: number, y: number, radius: number): Path2D => {
  const path = new Path2D()
  path.arc(x, y, radius, 0, Math.PI * 2)
  return path
}

const drawExit = (context: Context, game: Game, style: Style) => {
  const { exit } = game.level
  const phase = (game.time % compassPeriod) / compassPeriod
  context.strokeStyle = style.colors.exit
  context.lineWidth = 1.5
  context.globalAlpha = 0.35 * (1 - phase)
  context.stroke(circle(exit.x + exit.w / 2, exit.y + exit.h / 2, 20 + phase * 140))
  context.globalAlpha = 0.15 + 0.85 * (game.exitLit / tuning.exitLitTime)
  context.lineWidth = 3
  context.strokeRect(exit.x, exit.y, exit.w, exit.h)
}

const drawChimes = (context: Context, game: Game, style: Style) => {
  for (const chime of game.chimes) {
    const ringing = chime.remaining > 0
    const seen = Math.max(chime.revealed / tuning.hunterRevealTime, ringing ? 1 : 0)
    if (seen <= 0) continue
    const shake = ringing ? Math.sin(game.time * 20) * 2 : 0
    const path = circle(chime.x, chime.y, chime.radius + shake)
    path.moveTo(chime.x, chime.y - chime.radius)
    path.lineTo(chime.x, chime.y - chime.radius - 40)
    context.globalAlpha = seen
    context.strokeStyle = style.colors.chime
    context.lineWidth = ringing ? 3 : 2
    context.stroke(path)
  }
}

const drawHunterOf = (context: Context, hunter: Hunter, time: number, style: Style) => {
  const alert = hunter.mode !== 'patrol'
  const seen = alert ? 1 : hunter.revealed / tuning.hunterRevealTime
  if (seen <= 0) return
  context.globalAlpha = seen
  context.strokeStyle = alert ? style.colors.hazard : style.figure
  drawHunter(context, hunter, time)
}

const drawAim = (context: Context, game: Game, style: Style) => {
  if (!game.player.aiming) return
  const path = pebblePath(game.player, game.level.platforms, game.chimes)
  context.fillStyle = style.figure
  for (const [index, point] of path.entries()) {
    const dot = new Path2D()
    dot.arc(point.x, point.y, 1.6, 0, Math.PI * 2)
    context.globalAlpha = 0.7 * (1 - index / (path.length + 4))
    context.fill(dot)
  }
  const last = path.at(-1)
  if (last === undefined) return
  const target = new Path2D()
  target.arc(last.x, last.y, 6 + Math.sin(game.time * 8), 0, Math.PI * 2)
  context.strokeStyle = style.figure
  context.globalAlpha = 0.5
  context.lineWidth = 1.2
  context.stroke(target)
}

const drawPebbles = (context: Context, game: Game, style: Style) => {
  context.globalAlpha = 0.7
  context.fillStyle = style.figure
  for (const pebble of game.pebbles) context.fillRect(pebble.x - 2, pebble.y - 2, 4, 4)
}

const drawScene = (context: Context, game: Game, frame: Frame) => {
  const { camera, style } = frame
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = style.trail
  context.fillStyle = style.background
  context.fillRect(0, 0, camera.width, camera.height)
  context.globalAlpha = 1
  context.setTransform(
    camera.scale,
    0,
    0,
    camera.scale,
    -camera.x * camera.scale,
    -camera.y * camera.scale,
  )
  context.lineCap = 'round'
  drawWaves(context, game.waves, game.time, style)
  drawInk(context, game.strokes, game.time, { camera, style })
  drawExit(context, game, style)
  drawChimes(context, game, style)
  for (const hunter of game.hunters) drawHunterOf(context, hunter, game.time, style)
  for (const eye of game.eyes) drawEye(context, eye, style)
  drawPebbles(context, game, style)
  drawAim(context, game, style)
  drawPlayer(context, game, frame.landedAt, style.figure)
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = 1
}

const pixels = { canvas: undefined as HTMLCanvasElement | undefined }

const drawPixelated = (context: Context, game: Game, frame: Frame) => {
  const { camera, style } = frame
  const canvas = (pixels.canvas ??= document.createElement('canvas'))
  const width = Math.max(1, Math.round(camera.width / style.pixel))
  const height = Math.max(1, Math.round(camera.height / style.pixel))
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
  const small = canvas.getContext('2d')
  if (small === null) return
  const scaled = { ...camera, scale: camera.scale / style.pixel, width, height }
  drawScene(small, game, { ...frame, camera: scaled })
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.imageSmoothingEnabled = false
  context.drawImage(canvas, 0, 0, camera.width, camera.height)
}

export const render = (context: Context, game: Game, frame: Frame) => {
  if (frame.style.pixel > 1) drawPixelated(context, game, frame)
  else drawScene(context, game, frame)
  overlays.draw(context, frame.camera, frame.style)
}
