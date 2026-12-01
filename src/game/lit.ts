import { tuning } from '@/core/tuning'
import type { Point, Wave } from '@/core/types'

const band = 24

export const litBy = (point: Point, waves: readonly Wave[], time: number): number =>
  waves.reduce((brightest, wave) => {
    const front = (time - wave.born) * tuning.waveSpeed
    if (front <= 0 || front > wave.radius + band) return brightest
    const gap = Math.abs(Math.hypot(point.x - wave.x, point.y - wave.y) - front)
    if (gap > band) return brightest
    const light = (1 - gap / band) * (1 - (front / (wave.radius + band)) * 0.6)
    return Math.max(brightest, light)
  }, 0)
