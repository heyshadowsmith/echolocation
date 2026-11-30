export type Gesture = 'pending' | 'jump' | 'pulse' | 'aim'

export interface Drag {
  dx: number
  dy: number
}

const moveThreshold = 16
const pullReach = 70

export const classify = (gesture: Gesture, drag: Drag): Gesture => {
  if (gesture !== 'pending' || Math.hypot(drag.dx, drag.dy) < moveThreshold) return gesture
  return drag.dy < -moveThreshold && Math.abs(drag.dy) > Math.abs(drag.dx) ? 'pulse' : 'aim'
}

export const slingshot = (drag: Drag): Drag => {
  const length = Math.max(1, Math.hypot(drag.dx, drag.dy))
  const pull = Math.min(1, length / pullReach)
  return { dx: (-drag.dx / length) * pull, dy: (-drag.dy / length) * pull }
}
