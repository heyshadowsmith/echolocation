const largest = 4_294_967_295

export const parseSeed = (value: unknown): number | undefined => {
  if (typeof value !== 'string' || !/^\d{1,10}$/.test(value)) return undefined
  const seed = Number(value)
  return seed <= largest ? seed : undefined
}

export const freshSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1

export const parseDepth = (value: unknown): number | undefined => {
  if (typeof value !== 'string' || !/^\d{1,2}$/.test(value)) return undefined
  const depth = Number(value)
  return depth >= 1 ? depth : undefined
}
