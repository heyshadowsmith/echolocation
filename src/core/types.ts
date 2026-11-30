export type PlatformMaterial = 'stone' | 'moss' | 'hazard'
export type InkMaterial = PlatformMaterial | 'chime' | 'exit'
export type SoundVerb = 'footstep' | 'landing' | 'tap' | 'clap' | 'pebble' | 'chime'
export type SoundSurface = 'stone' | 'moss' | 'air'

export interface Point {
  x: number
  y: number
}

export interface Box extends Point {
  w: number
  h: number
}

export interface Platform extends Box {
  mat: PlatformMaterial
}

export interface ChimeSpot extends Point {
  radius: number
}

export interface HunterSpot extends Point {
  minX: number
  maxX: number
}

export interface Level {
  name: string
  hint: string
  width: number
  height: number
  spawn: Point
  platforms: readonly Platform[]
  chimes: readonly ChimeSpot[]
  enemies: readonly HunterSpot[]
  exit: Box
}

export interface Controls {
  left: boolean
  right: boolean
  jump: boolean
  pulse: boolean
  pebble: boolean
  aim: Point | null
}

export interface Player extends Box {
  vx: number
  vy: number
  facing: 1 | -1
  grounded: boolean
  ground: SoundSurface
  coyote: number
  buffer: number
  stepTimer: number
  charge: number
  charging: boolean
  jumpHeld: boolean
  pebbleHeld: boolean
  cooldown: number
}

export interface Wave extends Point {
  radius: number
  born: number
  verb: SoundVerb
}

export interface Stroke {
  x1: number
  y1: number
  x2: number
  y2: number
  mat: InkMaterial
  born: number
  seed: number
  nx: number
  ny: number
}

type HunterMode = 'patrol' | 'charge' | 'search'

export interface Hunter extends Box {
  minX: number
  maxX: number
  dir: 1 | -1
  mode: HunterMode
  targetX: number
  timer: number
  revealed: number
  echoed: boolean
}

export interface Imprint {
  hunter: Hunter
  born: number
}

export interface Pebble extends Point {
  vx: number
  vy: number
  bounces: number
  age: number
}

export interface Chime extends ChimeSpot {
  remaining: number
  pulseTimer: number
  revealed: number
}

export type Pending =
  | { kind: 'alert'; at: number; hunter: number; target: Point }
  | { kind: 'strike'; at: number; chime: number; verb: SoundVerb }

export type GameEvent =
  | { kind: 'sound'; verb: SoundVerb; x: number; y: number; radius: number }
  | { kind: 'silenced'; verb: SoundVerb; x: number; y: number }
  | { kind: 'alert'; x: number; y: number; hunter: Point }
  | { kind: 'resonance'; x: number; y: number }
  | { kind: 'echo'; x: number; y: number }
  | { kind: 'jump' }
  | { kind: 'throw' }
  | { kind: 'death'; cause: string }
  | { kind: 'escape' }
  | { kind: 'violation'; message: string }

type Status = 'playing' | 'dead' | 'escaped'

export interface Sound extends Point {
  verb: SoundVerb
  surface: SoundSurface
  intensity: number
}

export interface Game {
  level: Level
  time: number
  status: Status
  statusTime: number
  deaths: number
  player: Player
  hunters: readonly Hunter[]
  pebbles: readonly Pebble[]
  chimes: readonly Chime[]
  waves: readonly Wave[]
  strokes: readonly Stroke[]
  pending: readonly Pending[]
  exitLit: number
  imprints: readonly Imprint[]
  events: readonly GameEvent[]
}
