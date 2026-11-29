import type { Game, Point } from '@/core/types'

export interface Camera {
  x: number
  y: number
  scale: number
  width: number
  height: number
}

const span = (focus: number, view: number, world: number): number =>
  view >= world ? (world - view) / 2 : Math.min(world - view, Math.max(0, focus - view / 2))

export const cameraFor = (game: Game, width: number, height: number): Camera => {
  const scale = Math.min(height / game.level.height, width / 900)
  const viewWidth = width / scale
  const viewHeight = height / scale
  const focusX = game.player.x + game.player.w / 2
  const focusY = game.player.y + game.player.h / 2
  return {
    x: span(focusX, viewWidth, game.level.width),
    y: span(focusY, viewHeight, game.level.height),
    scale,
    width,
    height,
  }
}

export const screenToWorld = (camera: Camera, screen: Point): Point => ({
  x: screen.x / camera.scale + camera.x,
  y: screen.y / camera.scale + camera.y,
})
