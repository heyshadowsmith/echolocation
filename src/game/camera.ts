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
  const scale = Math.min(height / viewHeight, width / narrowestView)
  const focusX = game.player.x + game.player.w / 2 + game.player.facing * lookahead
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
