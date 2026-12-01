import { tuning } from './tuning'

export const shownShare = (revealed: number): number => revealed / tuning.hunterRevealTime

export const chargeShare = (charge: number): number =>
  Math.min(1, charge / (tuning.tapTime + tuning.fullCharge))

export const exitShare = (lit: number): number => lit / tuning.exitLitTime

export const runShare = (vx: number): number => Math.min(1, Math.abs(vx) / tuning.runSpeed)

export const waveFront = (age: number): number => age * tuning.waveSpeed
