import { controls } from '@/core/controls'
import { runOperation } from '@/core/contracts/controls/controls.generated'

export type Gesture = 'pending' | 'pulse' | 'aim'

export interface Drag {
  dx: number
  dy: number
}

export const classify = (gesture: Gesture, drag: Drag): Gesture => {
  const result = runOperation(controls, 'read_gesture', { gesture, ...drag })
  return result.ok ? result.value.gesture : gesture
}

export const slingshot = (drag: Drag): Drag => {
  const result = runOperation(controls, 'pull_aim', drag)
  return result.ok ? { dx: result.value.x, dy: result.value.y } : { dx: 0, dy: 0 }
}
