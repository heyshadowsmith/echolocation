export const copyRoomLink = async (room: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(`${location.origin}${location.pathname}?room=${room}`)
  } catch {
    return false
  }
  return true
}
