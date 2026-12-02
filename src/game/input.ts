import { controls as rules } from '@/core/controls'
import { runOperation, type OperationResult } from '@/core/contracts/controls/controls.generated'
import type { Controls, Point } from '@/core/types'

export type TouchAction = 'jump' | 'pulse' | 'pebble'

export interface TouchState {
  x: number
  y: number
  aimX: number
  aimY: number
  jump: boolean
  pulse: boolean
  pebble: boolean
}

const keyMap: Readonly<Record<string, 'left' | 'right' | 'jump' | 'down' | 'pulse' | 'pebble'>> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'jump',
  ArrowUp: 'jump',
  KeyS: 'down',
  ArrowDown: 'down',
  Space: 'pulse',
  KeyE: 'pulse',
  KeyF: 'pebble',
}

export interface InputSource {
  controls: (toWorld: (screen: Point) => Point, hand: Point) => Controls
  touch: TouchState
  dispose: () => void
}

interface Pointer {
  left: boolean
  right: boolean
  aim: Point | null
}

type Held = (action: string) => boolean

const aimOf = (result: OperationResult<'key_aim' | 'pad_aim'>): Point | null =>
  result.ok && result.output !== 'no_aim' ? { x: result.value.x, y: result.value.y } : null

const keyAim = (held: Held): Point | null =>
  aimOf(
    runOperation(rules, 'key_aim', {
      left: held('left'),
      right: held('right'),
      up: held('jump'),
      down: held('down'),
    }),
  )

const stickAim = (touch: TouchState): Point | null =>
  aimOf(
    runOperation(rules, 'pad_aim', {
      aim_x: touch.aimX,
      aim_y: touch.aimY,
      move_x: touch.x,
      move_y: touch.y,
    }),
  )

const steerOf = (held: Held, touch: TouchState): { left: boolean; right: boolean } => {
  const result = runOperation(rules, 'steer_pad', {
    left_key: held('left'),
    right_key: held('right'),
    drag: touch.x,
  })
  return result.ok ? result.value : { left: false, right: false }
}

const keysOf = (
  held: Held,
  pressed: (code: string) => boolean,
): { jump: boolean; pulse: boolean } => {
  const result = runOperation(rules, 'map_keys', {
    aiming: held('pebble'),
    jump_key: held('jump'),
    space: pressed('Space'),
    e: pressed('KeyE'),
  })
  return result.ok ? result.value : { jump: false, pulse: false }
}

const mouseAim = (mouse: Pointer, toWorld: (screen: Point) => Point, hand: Point): Point | null => {
  if (!mouse.right || mouse.aim === null) return null
  const target = toWorld(mouse.aim)
  return { x: target.x - hand.x, y: target.y - hand.y }
}

const pointerAt = (canvas: HTMLCanvasElement, event: MouseEvent): Point => {
  const rect = canvas.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

type Binding = readonly [EventTarget, string, (event: never) => void]

const bind = (bindings: readonly Binding[]): (() => void) => {
  for (const [target, type, handler] of bindings)
    target.addEventListener(type, handler as EventListener)
  return () => {
    for (const [target, type, handler] of bindings) {
      target.removeEventListener(type, handler as EventListener)
    }
  }
}

export const isTyping = (event: Event): boolean => {
  const target = event.target
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  )
}

const onKey = (keys: Set<string>, down: boolean) => (event: KeyboardEvent) => {
  if (keyMap[event.code] === undefined || isTyping(event)) return
  event.preventDefault()
  if (down) keys.add(event.code)
  else keys.delete(event.code)
}

export const createInput = (canvas: HTMLCanvasElement): InputSource => {
  const keys = new Set<string>()
  const touch: TouchState = {
    x: 0,
    y: 0,
    aimX: 0,
    aimY: 0,
    jump: false,
    pulse: false,
    pebble: false,
  }
  const mouse: Pointer = { left: false, right: false, aim: null }

  const held = (action: string) => [...keys].some((key) => keyMap[key] === action)
  const onMouse = (down: boolean) => (event: MouseEvent) => {
    mouse.aim = pointerAt(canvas, event)
    if (event.button === 0) mouse.left = down
    if (event.button === 2) mouse.right = down
  }
  const track = (event: MouseEvent) => {
    mouse.aim = pointerAt(canvas, event)
  }
  const keyDown = onKey(keys, true)
  const keyUp = onKey(keys, false)
  const mouseDown = onMouse(true)
  const mouseUp = onMouse(false)
  const noMenu = (event: Event) => {
    event.preventDefault()
  }
  const clear = () => {
    keys.clear()
    mouse.left = false
    mouse.right = false
  }

  const unbind = bind([
    [globalThis, 'keydown', keyDown],
    [globalThis, 'keyup', keyUp],
    [globalThis, 'blur', clear],
    [canvas, 'mousedown', mouseDown],
    [globalThis, 'mouseup', mouseUp],
    [canvas, 'contextmenu', noMenu],
    [canvas, 'mousemove', track],
  ] as const)

  const pressed = (code: string) => keys.has(code)

  return {
    touch,
    controls: (toWorld, hand) => {
      const mapped = keysOf(held, pressed)
      return {
        ...steerOf(held, touch),
        jump: mapped.jump || touch.jump,
        pulse: mapped.pulse || mouse.left || touch.pulse,
        pebble: held('pebble') || mouse.right || touch.pebble,
        aim: mouseAim(mouse, toWorld, hand) ?? keyAim(held) ?? stickAim(touch),
      }
    },
    dispose: unbind,
  }
}
