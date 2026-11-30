import { styles, type StyleName } from './styles'

const storageKey = 'echolocation-style'

const isStyleName = (value: unknown): value is StyleName =>
  styles.some((style) => style.name === value)

export const loadStyle = (): StyleName => {
  try {
    const saved = localStorage.getItem(storageKey)
    return isStyleName(saved) ? saved : 'ink'
  } catch {
    return 'ink'
  }
}

export const saveStyle = (name: StyleName) => {
  try {
    localStorage.setItem(storageKey, name)
  } catch {
    return
  }
}

export const nextStyle = (name: StyleName): StyleName => {
  const index = styles.findIndex((style) => style.name === name)
  return styles[(index + 1) % styles.length]?.name ?? 'ink'
}
