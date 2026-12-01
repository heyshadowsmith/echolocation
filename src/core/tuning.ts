export const tuning = {
  coyoteTime: 0.09,
  jumpBuffer: 0.12,
  waveSpeed: 720,
  sweepTime: 2,
  sweepLasts: 3600,
  inkLife: 4,
  pebbleGravity: 1400,
  crumbleDelay: 0.55,
  crumbleRespawn: 3.5,
  exitLitTime: 2.5,
  restartDelay: 1.2,
  maxStrokes: 5000,
  strokeGap: 48,
} as const

export const playerSize = { w: 18, h: 30 } as const
export const hunterSize = { w: 34, h: 40 } as const
export const pebbleSize = 6
