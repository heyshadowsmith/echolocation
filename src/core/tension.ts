import { runOperation } from './contracts/echoes/echoes.generated'
import { echoes } from './echoes'
import { centerOf, distance } from './geometry'
import { spiderCenter } from './spiders'
import type { Game } from './types'

export const tensionOf = (game: Game): number => {
  const center = centerOf(game.player)
  const result = runOperation(echoes, 'measure_danger', {
    hunters: game.hunters.map((hunter) => ({
      mode: hunter.mode,
      distance: distance(centerOf(hunter), center),
    })),
    eyes: game.eyes.map((eye) => distance(eye, center)),
    spiders: game.spiders.map((spider) => ({
      mode: spider.mode,
      distance: distance(spiderCenter(spider), center),
    })),
  })
  return result.ok ? result.value.tension : 0
}
