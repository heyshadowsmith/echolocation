import type { GameEvent } from '@/core/types'

type Pattern = readonly number[]

const patternOf = (event: GameEvent): Pattern => {
  switch (event.kind) {
    case 'sound': {
      if (event.verb === 'landing') return [12]
      if (event.verb === 'clap') return [18]
      return event.verb === 'tap' ? [6] : []
    }
    case 'throw': {
      return [8]
    }
    case 'flap': {
      return [5]
    }
    case 'kick': {
      return [7]
    }
    case 'collapse': {
      return [25]
    }
    case 'slain': {
      return [30, 30, 50]
    }
    case 'death': {
      return [60, 40, 90]
    }
    case 'escape': {
      return [20, 40, 20]
    }
    default: {
      return []
    }
  }
}

export const buzz = (events: readonly GameEvent[]) => {
  if (!('vibrate' in navigator)) return
  const pattern = events.map((event) => patternOf(event)).find((found) => found.length > 0)
  if (pattern !== undefined) navigator.vibrate([...pattern])
}
