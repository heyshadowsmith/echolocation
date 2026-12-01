export const tuning = {
  coyoteTime: 0.09,
  jumpBuffer: 0.12,
  tapTime: 0.2,
  fullCharge: 1,
  waveSpeed: 720,
  sweepTime: 2,
  sweepLasts: 3600,
  inkLife: 4,
  pebbleGravity: 1400,
  pebbleSpeed: 620,
  pebbleRestitution: 0.55,
  pebbleMaxBounces: 3,
  pebbleCooldown: 0.45,
  pebbleImpactScale: 700,
  pebbleLife: 6,
  chimePulseInterval: 0.9,
  hunterRevealTime: 1.3,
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
