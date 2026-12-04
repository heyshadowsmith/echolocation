export const tunings = {
  jumpRise: 700,
  flapRise: 540,
  kick: { rise: 620, push: 270, seconds: 0.2 },
  jumpCut: 0.45,
  slideSpeed: 60,
  run: { speed: 230, groundAccel: 2600, airAccel: 1500 },
  gravity: 2100,
  fastestFall: 1300,
  grace: { buffer: 0.12, coyote: 0.09 },
  wallRun: { rise: 520, fast: 200 },
} as const
