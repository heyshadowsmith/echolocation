import type { Controls, Point } from '@/core/types'

export type TouchAction = 'jump' | 'pulse' | 'pebble'

export interface TouchState {
  x: number
  y: number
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

const keyAim = (held: Held): Point | null => {
  const x = Number(held('right')) - Number(held('left'))
  const y = Number(held('down')) - Number(held('jump'))
  return x === 0 && y === 0 ? null : { x, y }
}

const stickAim = (touch: TouchState): Point | null =>
  Math.hypot(touch.x, touch.y) > 0.35 ? { x: touch.x, y: touch.y } : null

const mouseAim = (mouse: Pointer, toWorld: (screen: Point) => Point, hand: Point): Point | null => {
  if (!mouse.right || mouse.aim === null) return null
  const target = toWorld(mouse.aim)
  return { x: target.x - hand.x, y: target.y - hand.y }
}

const pointerAt = (canvas: HTMLCanvasElement, event: MouseEvent): Point => {
  const rect = canvas.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

export const createInput = (canvas: HTMLCanvasElement): InputSource => {
  const keys = new Set<string>()
  const touch: TouchState = { x: 0, y: 0, jump: false, pulse: false, pebble: false }
  const mouse: Pointer = { left: false, right: false, aim: null }

  const held = (action: string) => [...keys].some((key) => keyMap[key] === action)
  const onKey = (down: boolean) => (event: KeyboardEvent) => {
    if (keyMap[event.code] === undefined) return
    event.preventDefault()
    if (down) keys.add(event.code)
    else keys.delete(event.code)
  }
  const onMouse = (down: boolean) => (event: MouseEvent) => {
    mouse.aim = pointerAt(canvas, event)
    if (event.button === 0) mouse.left = down
    if (event.button === 2) mouse.right = down
  }
  const track = (event: MouseEvent) => {
    mouse.aim = pointerAt(canvas, event)
  }
  const keyDown = onKey(true)
  const keyUp = onKey(false)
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

  addEventListener('keydown', keyDown)
  addEventListener('keyup', keyUp)
  addEventListener('blur', clear)
  canvas.addEventListener('mousedown', mouseDown)
  addEventListener('mouseup', mouseUp)
  canvas.addEventListener('contextmenu', noMenu)
  canvas.addEventListener('mousemove', track)

  return {
    touch,
    controls: (toWorld, hand) => ({
      left: held('left') || touch.x < -0.3,
      right: held('right') || touch.x > 0.3,
      jump: held('jump') || touch.jump,
      pulse: held('pulse') || mouse.left || touch.pulse,
      pebble: held('pebble') || mouse.right || touch.pebble,
      aim: mouseAim(mouse, toWorld, hand) ?? keyAim(held) ?? stickAim(touch),
    }),
    dispose: () => {
      removeEventListener('keydown', keyDown)
      removeEventListener('keyup', keyUp)
      removeEventListener('blur', clear)
      canvas.removeEventListener('mousedown', mouseDown)
      removeEventListener('mouseup', mouseUp)
      canvas.removeEventListener('contextmenu', noMenu)
      canvas.removeEventListener('mousemove', track)
    },
  }
}
