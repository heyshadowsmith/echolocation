import { centerOf, distance } from './geometry'
import { spiderCenter } from './spiders'
import type { Game } from './types'

const hunterReach = 320
const eyeReach = 260

export const tensionOf = (game: Game): number => {
  const center = centerOf(game.player)
  const hunters = game.hunters.map((hunter) => {
    if (hunter.mode === 'charge') return 1
    if (hunter.mode === 'search') return 0.7
    const gap = distance(centerOf(hunter), center)
    return Math.max(0, 0.35 * (1 - gap / hunterReach))
  })
  const eyes = game.eyes.map((eye) => Math.max(0, 0.5 * (1 - distance(eye, center) / eyeReach)))
  const spiders = game.spiders.map((spider) =>
    spider.mode === 'rush'
      ? 0.8
      : Math.max(0, 0.5 * (1 - distance(spiderCenter(spider), center) / eyeReach)),
  )
  return Math.max(0, ...hunters, ...eyes, ...spiders)
}
