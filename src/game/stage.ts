import { noise } from '@/core/geometry'
import type { Controls, Game } from '@/core/types'
import type { Anim } from './animator'
import { frameThreshold, type Camera } from './camera'
import type { Effects } from './effects'
import type { Party } from './party'
import { render } from './renderer'

const fitCanvas = (canvas: HTMLCanvasElement) => {
  const ratio = Math.min(3, devicePixelRatio || 1)
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
}

export const listen = (canvas: HTMLCanvasElement, unlock: () => void): (() => void) => {
  const observer = new ResizeObserver(() => {
    fitCanvas(canvas)
  })
  fitCanvas(canvas)
  observer.observe(canvas)
  addEventListener('pointerdown', unlock)
  addEventListener('keydown', unlock)
  return () => {
    observer.disconnect()
    removeEventListener('pointerdown', unlock)
    removeEventListener('keydown', unlock)
  }
}

export const resting: Controls = {
  left: false,
  right: false,
  jump: false,
  pulse: false,
  pebble: false,
  aim: null,
}

export interface Scene {
  game: Game
  camera: Camera
  anim: Anim
  partnerAnims: ReadonlyMap<number, Anim>
  fx: Effects
  lite: boolean
  depth: number
  party: Pick<Party, 'roster'> | undefined
}

const viewOf = ({ camera, game, fx }: Scene): Camera => {
  const { player } = game
  const still = player.grounded && Math.abs(player.vx) < 5 ? 1 : 0
  const t = game.time
  const shakeX = (noise(t * 61) - 0.5) * 2 * fx.shake
  const shakeY = (noise(t * 47 + 3) - 0.5) * 2 * fx.shake
  return {
    ...camera,
    x: camera.x + Math.sin(t * 0.45) * 5 * still + shakeX,
    y: camera.y + Math.cos(t * 0.33) * 3.5 * still + shakeY,
  }
}

export const drawStage = (
  context: CanvasRenderingContext2D,
  scene: Scene,
  fault: (message: string) => void,
) => {
  const framed = frameThreshold(viewOf(scene), scene.game, fault)
  const names = new Map(
    (scene.party?.roster() ?? []).map((member) => [member.seat, member.name ?? ''] as const),
  )
  render(context, scene.game, { ...scene, ...framed, names })
}
