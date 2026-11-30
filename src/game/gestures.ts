export type Gesture = 'pending' | 'moving' | 'jump' | 'pulse' | 'aim'

export interface Drag {
  dx: number
  dy: number
}

const intent = 6
const moveThreshold = 16
const regret = 0.2
const pullReach = 70

const directionOf = (drag: Drag): Gesture =>
  drag.dy < 0 && Math.abs(drag.dy) > Math.abs(drag.dx) ? 'pulse' : 'aim'

export const classify = (gesture: Gesture, drag: Drag, age = 0): Gesture => {
  if (gesture === 'pulse' || gesture === 'aim') return gesture
  const length = Math.hypot(drag.dx, drag.dy)
  if (gesture === 'jump')
    return age < regret && length >= moveThreshold ? directionOf(drag) : gesture
  if (length >= moveThreshold) return directionOf(drag)
  return length >= intent ? 'moving' : gesture
}

export const slingshot = (drag: Drag): Drag => {
  const length = Math.max(1, Math.hypot(drag.dx, drag.dy))
  const pull = Math.min(1, length / pullReach)
  return { dx: (-drag.dx / length) * pull, dy: (-drag.dy / length) * pull }
}
