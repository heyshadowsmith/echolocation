import type { Game, Point } from '@/core/types'

export interface Camera {
  x: number
  y: number
  scale: number
  width: number
  height: number
}

const viewHeight = 460
const narrowestView = 520
const lookahead = 70
const portraitWidth = 380
const portraitLookahead = 100
const lift = 30
const follow = 5
const snapDistance = 400

const span = (focus: number, view: number, world: number): number =>
  view >= world ? (world - view) / 2 : Math.min(world - view, Math.max(0, focus - view / 2))

export const cameraFor = (
  game: Game,
  size: { width: number; height: number },
  previous?: Camera,
  dt = 0,
): Camera => {
  const { width, height } = size
  const portrait = height > width
  const scale = portrait
    ? width / portraitWidth
    : Math.min(height / viewHeight, width / narrowestView)
  const lead = portrait ? portraitLookahead : lookahead
  const focusX =
    game.player.x + game.player.w / 2 + game.player.facing * lead + game.player.vx * 0.3
  const focusY = game.player.y + game.player.h / 2 - lift
  const target = {
    x: span(focusX, width / scale, game.level.width),
    y: span(focusY, height / scale, game.level.height),
  }
  if (
    previous?.scale !== scale ||
    Math.hypot(target.x - previous.x, target.y - previous.y) > snapDistance
  ) {
    return { ...target, scale, width, height }
  }
  const blend = 1 - Math.exp(-follow * dt)
  return {
    x: previous.x + (target.x - previous.x) * blend,
    y: previous.y + (target.y - previous.y) * blend,
    scale,
    width,
    height,
  }
}

export const screenToWorld = (camera: Camera, screen: Point): Point => ({
  x: screen.x / camera.scale + camera.x,
  y: screen.y / camera.scale + camera.y,
})

const zoomTime = 2
const frameMargin = 0.92

const ease = (value: number): number => value * value * (3 - 2 * value)

export const zoomOf = (game: Game): number =>
  game.status === 'escaped' ? ease(Math.min(1, game.statusTime / zoomTime)) : 0

export const zoomOut = (
  camera: Camera,
  size: { width: number; height: number },
  amount: number,
): Camera => {
  if (amount <= 0) return camera
  const whole = Math.min(camera.width / size.width, camera.height / size.height) * frameMargin
  const scale = camera.scale ** (1 - amount) * whole ** amount
  const from = {
    x: camera.x + camera.width / camera.scale / 2,
    y: camera.y + camera.height / camera.scale / 2,
  }
  const center = {
    x: from.x + (size.width / 2 - from.x) * amount,
    y: from.y + (size.height / 2 - from.y) * amount,
  }
  return {
    ...camera,
    scale,
    x: center.x - camera.width / scale / 2,
    y: center.y - camera.height / scale / 2,
  }
}
