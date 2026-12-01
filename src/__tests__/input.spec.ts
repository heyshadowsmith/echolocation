import { describe, expect, it } from 'vitest'
import { createInput } from '@/game/input'

const press = (target: EventTarget, code: string) => {
  const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

describe('the keys of the game', () => {
  it('leave a text field alone, and take the keys anywhere else', () => {
    const canvas = document.createElement('canvas')
    const field = document.createElement('input')
    document.body.append(canvas, field)
    const input = createInput(canvas)
    const typed = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'Space'].map((code) =>
      press(field, code),
    )
    const played = press(document.body, 'KeyA')
    input.dispose()
    canvas.remove()
    field.remove()
    expect([typed, played]).toStrictEqual([[false, false, false, false, false, false, false], true])
  })
})
