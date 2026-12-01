import { afterEach, describe, expect, it } from 'vitest'
import { preventDoubleTapZoom } from '@/game/no-zoom'

const add = (tag: string): Element => {
  const element = document.createElement(tag)
  document.body.append(element)
  return element
}

const tap = (target: Element, time: number): Event => {
  const event = new Event('touchend', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'timeStamp', { value: time })
  target.dispatchEvent(event)
  return event
}

describe('preventDoubleTapZoom', () => {
  const stops: (() => void)[] = []

  afterEach(() => {
    for (const stop of stops.splice(0)) stop()
    document.body.replaceChildren()
  })

  it('blocks the second of two quick taps, which would zoom the page', () => {
    stops.push(preventDoubleTapZoom(document))
    const pad = add('div')
    expect([tap(pad, 1000).defaultPrevented, tap(pad, 1200).defaultPrevented]).toStrictEqual([
      false,
      true,
    ])
  })

  it('lets two slow taps through', () => {
    stops.push(preventDoubleTapZoom(document))
    const pad = add('div')
    expect([tap(pad, 1000).defaultPrevented, tap(pad, 1500).defaultPrevented]).toStrictEqual([
      false,
      false,
    ])
  })

  it('lets quick taps on a button through, so that each one clicks', () => {
    stops.push(preventDoubleTapZoom(document))
    const button = add('button')
    expect([tap(button, 1000).defaultPrevented, tap(button, 1100).defaultPrevented]).toStrictEqual([
      false,
      false,
    ])
  })

  it('blocks a double click', () => {
    stops.push(preventDoubleTapZoom(document))
    const event = new MouseEvent('dblclick', { bubbles: true, cancelable: true })
    document.body.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})
