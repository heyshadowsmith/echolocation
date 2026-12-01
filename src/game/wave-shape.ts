import { castRay } from '@/core/geometry'
import type { Platform, Wave } from '@/core/types'

const reach = new WeakMap<Wave, readonly number[]>()

const reachOf = (wave: Wave, platforms: readonly Platform[], rays: number): readonly number[] => {
  const known = reach.get(wave)
  if (known?.length === rays) return known
  const solids = platforms.filter((platform) => platform.mat !== 'hazard')
  const distances = Array.from({ length: rays }, (_, index) => {
    const angle = (index / rays) * Math.PI * 2
    const direction = { x: Math.cos(angle), y: Math.sin(angle) }
    return solids.reduce((nearest, platform) => {
      const hit = castRay(wave, direction, platform, nearest)
      return hit === undefined ? nearest : hit.distance
    }, wave.radius + 4)
  })
  reach.set(wave, distances)
  return distances
}

export const wavePath = (
  wave: Wave,
  radius: number,
  frame: { platforms: readonly Platform[]; rays: number },
): Path2D => {
  const distances = reachOf(wave, frame.platforms, frame.rays)
  const path = new Path2D()
  for (const [index, limit] of distances.entries()) {
    const angle = (index / distances.length) * Math.PI * 2
    const length = Math.min(radius, limit + 2)
    const x = wave.x + Math.cos(angle) * length
    const y = wave.y + Math.sin(angle) * length
    if (index === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  }
  path.closePath()
  return path
}
