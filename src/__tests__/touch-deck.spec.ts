import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TouchDeck from '@/components/TouchDeck.vue'

const pad = () => {
  const deck = mount(TouchDeck)
  const target = deck.findAll('[tabindex="-1"]')[1]
  return { deck, target }
}

const pointer = (type: string, x: number, y: number) =>
  new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true })

const presses = (deck: ReturnType<typeof mount>) => deck.emitted('press') ?? []

describe('TouchDeck', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('jumps while a finger rests on the right pad, and lets go when it lifts', async () => {
    const { deck, target } = pad()
    target?.element.dispatchEvent(pointer('pointerdown', 100, 100))
    await vi.advanceTimersByTimeAsync(90)
    target?.element.dispatchEvent(pointer('pointerup', 100, 100))
    expect(presses(deck)).toStrictEqual([
      ['jump', true],
      ['jump', false],
    ])
  })

  it('jumps for a quick tap', async () => {
    const { deck, target } = pad()
    target?.element.dispatchEvent(pointer('pointerdown', 100, 100))
    target?.element.dispatchEvent(pointer('pointerup', 100, 100))
    await vi.advanceTimersByTimeAsync(100)
    expect(presses(deck)).toStrictEqual([
      ['jump', true],
      ['jump', false],
    ])
  })

  it('pulses for a swipe up, and does not jump', async () => {
    const { deck, target } = pad()
    target?.element.dispatchEvent(pointer('pointerdown', 100, 100))
    target?.element.dispatchEvent(pointer('pointermove', 102, 60))
    await vi.advanceTimersByTimeAsync(400)
    target?.element.dispatchEvent(pointer('pointerup', 102, 60))
    expect(presses(deck)).toStrictEqual([
      ['pulse', true],
      ['pulse', false],
    ])
  })

  it('does not jump for a slow swipe that has started to move', async () => {
    const { deck, target } = pad()
    target?.element.dispatchEvent(pointer('pointerdown', 100, 100))
    target?.element.dispatchEvent(pointer('pointermove', 100, 92))
    await vi.advanceTimersByTimeAsync(150)
    target?.element.dispatchEvent(pointer('pointermove', 101, 70))
    target?.element.dispatchEvent(pointer('pointerup', 101, 70))
    expect(presses(deck)).toStrictEqual([
      ['pulse', true],
      ['pulse', false],
    ])
  })

  it('aims a pebble for a pull back, and does not jump', async () => {
    const { deck, target } = pad()
    target?.element.dispatchEvent(pointer('pointerdown', 100, 100))
    target?.element.dispatchEvent(pointer('pointermove', 60, 130))
    target?.element.dispatchEvent(pointer('pointerup', 60, 130))
    await vi.advanceTimersByTimeAsync(100)
    expect(presses(deck)).toStrictEqual([
      ['pebble', true],
      ['pebble', false],
    ])
  })
})
