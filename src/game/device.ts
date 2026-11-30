export interface Device {
  touch: boolean
  portrait: boolean
}

interface LockableOrientation {
  lock?: (orientation: string) => Promise<void>
}

const read = (): Device => ({
  touch: matchMedia('(pointer: coarse)').matches,
  portrait: matchMedia('(orientation: portrait)').matches,
})

export const watchDevice = (change: (device: Device) => void, hidden: () => void): (() => void) => {
  const update = () => {
    change(read())
  }
  const visibility = () => {
    if (document.visibilityState === 'hidden') hidden()
  }
  update()
  addEventListener('resize', update)
  document.addEventListener('visibilitychange', visibility)
  return () => {
    removeEventListener('resize', update)
    document.removeEventListener('visibilitychange', visibility)
  }
}

export const canFullscreen = (): boolean => document.fullscreenEnabled

export const goFullscreen = async () => {
  try {
    await document.documentElement.requestFullscreen()
    await (screen.orientation as LockableOrientation).lock?.('portrait')
  } catch {
    return
  }
}
