import { exitGlowTime } from './world'
import { waveSpeed } from './sonar'
import { fullVoice, revealTime } from './acts'
import { tunings } from './movement.tunings'
export const shownShare = (revealed: number): number => revealed / revealTime

export const chargeShare = (charge: number): number => Math.min(1, charge / fullVoice)

export const exitShare = (lit: number): number => lit / exitGlowTime

export const runShare = (vx: number): number => Math.min(1, Math.abs(vx) / tunings.run.speed)

export const waveFront = (age: number): number => age * waveSpeed
