import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TouchDeck from '@/components/TouchDeck.vue'

const deckWith = (label: string) => {
  const deck = mount(TouchDeck)
  const target = deck.find(`[aria-label="${label}"]`)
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

  it('jumps at once when the jump button is touched, and lets go when it lifts', () => {
    const { deck, target } = deckWith('Jump')
    target.element.dispatchEvent(pointer('pointerdown', 10, 10))
    const held = [...presses(deck)]
    target.element.dispatchEvent(pointer('pointerup', 10, 10))
    expect([held, presses(deck)]).toStrictEqual([
      [['jump', true]],
      [
        ['jump', true],
        ['jump', false],
      ],
    ])
  })

  it('pulses for a tap on the sound pad', async () => {
    const { deck, target } = deckWith('Sound pad')
    target.element.dispatchEvent(pointer('pointerdown', 100, 100))
    target.element.dispatchEvent(pointer('pointerup', 100, 100))
    await vi.advanceTimersByTimeAsync(100)
    expect(presses(deck)).toStrictEqual([
      ['pulse', true],
      ['pulse', false],
    ])
  })

  it('charges a clap while a swipe up is held', async () => {
    const { deck, target } = deckWith('Sound pad')
    target.element.dispatchEvent(pointer('pointerdown', 100, 100))
    target.element.dispatchEvent(pointer('pointermove', 102, 60))
    await vi.advanceTimersByTimeAsync(600)
    const held = [...presses(deck)]
    target.element.dispatchEvent(pointer('pointerup', 102, 60))
    expect([held, presses(deck)]).toStrictEqual([
      [['pulse', true]],
      [
        ['pulse', true],
        ['pulse', false],
      ],
    ])
  })

  it('aims a pebble for a pull back on the sound pad', () => {
    const { deck, target } = deckWith('Sound pad')
    target.element.dispatchEvent(pointer('pointerdown', 100, 100))
    target.element.dispatchEvent(pointer('pointermove', 60, 130))
    target.element.dispatchEvent(pointer('pointerup', 60, 130))
    expect(presses(deck)).toStrictEqual([
      ['pebble', true],
      ['pebble', false],
    ])
  })

  it('never jumps from the sound pad', async () => {
    const { deck, target } = deckWith('Sound pad')
    target.element.dispatchEvent(pointer('pointerdown', 100, 100))
    await vi.advanceTimersByTimeAsync(500)
    target.element.dispatchEvent(pointer('pointerup', 100, 100))
    await vi.advanceTimersByTimeAsync(100)
    expect(presses(deck).some(([action]) => action === 'jump')).toBe(false)
  })
})
