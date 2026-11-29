import type { Controls, Point } from '@/core/types'

export type TouchAction = 'jump' | 'pulse' | 'pebble'

export interface TouchState {
  axis: number
  jump: boolean
  pulse: boolean
  pebble: boolean
}

const keyMap: Readonly<Record<string, 'left' | 'right' | 'jump' | 'pulse' | 'pebble'>> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'jump',
  ArrowUp: 'jump',
  Space: 'pulse',
  KeyE: 'pulse',
  KeyF: 'pebble',
}

export interface InputSource {
  controls: (toWorld: (screen: Point) => Point) => Controls
  touch: TouchState
  dispose: () => void
}

export const createInput = (canvas: HTMLCanvasElement): InputSource => {
  const keys = new Set<string>()
  const touch: TouchState = { axis: 0, jump: false, pulse: false, pebble: false }
  const mouse = { left: false, right: false, aim: null as Point | null }

  const held = (action: string) => [...keys].some((key) => keyMap[key] === action)
  const onKey = (down: boolean) => (event: KeyboardEvent) => {
    if (keyMap[event.code] === undefined) return
    event.preventDefault()
    if (down) keys.add(event.code)
    else keys.delete(event.code)
  }
  const onMouse = (down: boolean) => (event: MouseEvent) => {
    const rect = canvas.getBoundingClientRect()
    mouse.aim = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    if (event.button === 0) mouse.left = down
    if (event.button === 2) mouse.right = down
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

  return {
    touch,
    controls: (toWorld) => ({
      left: held('left') || touch.axis < -0.3,
      right: held('right') || touch.axis > 0.3,
      jump: held('jump') || touch.jump,
      pulse: held('pulse') || mouse.left || touch.pulse,
      pebble: held('pebble') || mouse.right || touch.pebble,
      aim: mouse.right && mouse.aim !== null ? toWorld(mouse.aim) : null,
    }),
    dispose: () => {
      removeEventListener('keydown', keyDown)
      removeEventListener('keyup', keyUp)
      removeEventListener('blur', clear)
      canvas.removeEventListener('mousedown', mouseDown)
      removeEventListener('mouseup', mouseUp)
      canvas.removeEventListener('contextmenu', noMenu)
    },
  }
}
