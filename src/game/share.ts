const roomLink = (room: string): string => `${location.origin}${location.pathname}?room=${room}`

export const shareRoom = async (room: string): Promise<boolean> => {
  const url = roomLink(room)
  const sharer: Partial<Navigator> = navigator
  if (sharer.share === undefined) {
    await navigator.clipboard.writeText(url)
    return true
  }
  try {
    await sharer.share({ url })
  } catch {
    return false
  }
  return true
}
