import { runOperation } from '@/core/contracts/echoes/echoes.generated'
import { echoes } from '@/core/echoes'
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

export interface Framed {
  camera: Camera
  thickness: number
  sparse: boolean
}

const frameMargin = 0.92

export const frameThreshold = (
  camera: Camera,
  game: Game,
  report: (message: string) => void,
): Framed => {
  const plain = { camera, thickness: 1, sparse: false }
  if (game.status !== 'escaped') return plain
  const { width, height } = game.level
  const result = runOperation(echoes, 'frame_threshold', {
    lingered: game.statusTime,
    scale: camera.scale,
    whole: Math.min(camera.width / width, camera.height / height) * frameMargin,
    from_x: camera.x + camera.width / camera.scale / 2,
    from_y: camera.y + camera.height / camera.scale / 2,
    to_x: width / 2,
    to_y: height / 2,
  })
  if (!result.ok) {
    report(
      `frame_threshold: ${result.failures.map((failure) => failure.failure_message).join(', ')}`,
    )
    return plain
  }
  const { scale, x, y, thickness, sparse } = result.value
  return {
    camera: { ...camera, scale, x: x - camera.width / scale / 2, y: y - camera.height / scale / 2 },
    thickness,
    sparse,
  }
}
