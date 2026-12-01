const doubleTap = 300

const pressable = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('button, a, input, select, textarea') !== null

export const preventDoubleTapZoom = (root: Document): (() => void) => {
  const last = { time: -Infinity }
  const onTouchEnd = (event: Event) => {
    const quick = event.timeStamp - last.time < doubleTap
    last.time = event.timeStamp
    if (quick && event.cancelable && !pressable(event.target)) event.preventDefault()
  }
  const onDoubleClick = (event: Event) => {
    event.preventDefault()
  }
  root.addEventListener('touchend', onTouchEnd, { passive: false })
  root.addEventListener('dblclick', onDoubleClick, { passive: false })
  return () => {
    root.removeEventListener('touchend', onTouchEnd)
    root.removeEventListener('dblclick', onDoubleClick)
  }
}
