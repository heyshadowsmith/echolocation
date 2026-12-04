export type PlatformMaterial = 'stone' | 'moss' | 'hazard' | 'hollow' | 'crystal'
export type InkMaterial = PlatformMaterial | 'chime' | 'exit'
export type SoundVerb =
  'footstep' | 'landing' | 'tap' | 'clap' | 'pebble' | 'chime' | 'roll' | 'flap' | 'cry' | 'crack'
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
  crumble?: true
}

export interface ChimeSpot extends Point {
  radius: number
}

export interface HunterSpot extends Point {
  minX: number
  maxX: number
}

export interface EyeSpot extends Point {
  minX: number
  maxX: number
  nest?: true
}

export interface SpiderSpot extends Point {
  side: -1 | 1
  minY: number
  maxY: number
}

type ModeName = 'minor' | 'dorian' | 'phrygian' | 'lydian' | 'wholetone'

export interface Key {
  root: number
  mode: ModeName
}

export interface Level {
  name: string
  width: number
  height: number
  spawn: Point
  platforms: readonly Platform[]
  chimes: readonly ChimeSpot[]
  enemies: readonly HunterSpot[]
  eyes: readonly EyeSpot[]
  spiders: readonly SpiderSpot[]
  stones: readonly Point[]
  flares: readonly Point[]
  halls: readonly Box[]
  darks: readonly Box[]
  theme: 'stone' | 'overgrown' | 'crystal'
  key: Key
  exit: Box
  faults: readonly string[]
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
  charge: number
  charging: boolean
  jumpHeld: boolean
  flapped: boolean
  lock: number
  cling: -1 | 0 | 1
  aiming: boolean
  aim: Point
  cooldown: number
}

export interface Wave extends Point {
  radius: number
  born: number
  verb: SoundVerb
}

export interface EchoNote {
  delay: number
  degree: number
  mat: InkMaterial
}

export interface Stroke {
  x1: number
  y1: number
  x2: number
  y2: number
  mat: InkMaterial
  born: number
  lasts: number
  seed: number
  nx: number
  ny: number
  verb?: SoundVerb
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
}

export interface Pebble extends Point {
  vx: number
  vy: number
  bounces: number
  age: number
  partner?: boolean
}

export type EyeKind = 'eye' | 'nest' | 'hatchling'

export interface Eye extends EyeSpot {
  kind: EyeKind
  radius: number
  speed: number
  dir: 1 | -1
  spin: number
  clatter: number
  revealed: number
}

export interface Spider extends SpiderSpot {
  dir: 1 | -1
  mode: 'crawl' | 'rush' | 'wait'
  targetY: number
  timer: number
  revealed: number
}

export interface Ledge {
  platform: Platform
  state: 'whole' | 'cracking' | 'fallen'
  timer: number
}

export interface Stone extends Point {
  found: boolean
  revealed: number
}

export interface Wall {
  platform: Platform
  state: 'whole' | 'struck' | 'open'
  timer: number
  hit: boolean
}

export interface Chime extends ChimeSpot {
  remaining: number
  pulseTimer: number
  revealed: number
}

export type Pending =
  | { kind: 'alert'; at: number; hunter: number; target: Point }
  | { kind: 'strike'; at: number; chime: number; verb: SoundVerb }
  | { kind: 'skitter'; at: number; spider: number; target: Point }
  | { kind: 'echo'; at: number; sound: Sound }
  | { kind: 'break'; at: number; wall: number }

export type GameEvent =
  | {
      kind: 'sound'
      verb: SoundVerb
      x: number
      y: number
      radius: number
      notes: readonly EchoNote[]
      source: Sound
    }
  | { kind: 'silenced'; verb: SoundVerb; x: number; y: number }
  | { kind: 'alert'; x: number; y: number; hunter: Point }
  | { kind: 'calm'; x: number; y: number }
  | { kind: 'resonance'; x: number; y: number }
  | { kind: 'jump' }
  | { kind: 'flap' }
  | { kind: 'kick' }
  | { kind: 'throw' }
  | { kind: 'slain'; creature: Creature; x: number; y: number }
  | { kind: 'skitter'; x: number; y: number }
  | { kind: 'collapse'; x: number; y: number; w: number }
  | { kind: 'found'; x: number; y: number }
  | { kind: 'struck'; x: number; y: number; w: number; h: number }
  | { kind: 'opened'; x: number; y: number; w: number; h: number }
  | { kind: 'death'; cause: string }
  | { kind: 'escape' }
  | { kind: 'violation'; message: string }

type Status = 'playing' | 'dead' | 'escaped' | 'home'

export type Creature = 'hunter' | 'eye' | 'spider'

export interface Sound extends Point {
  verb: SoundVerb
  surface: SoundSurface
  intensity: number
  heard?: boolean
  from?: number
  echo?: boolean
}

export interface PartnerPose extends Pick<
  Player,
  | 'x'
  | 'y'
  | 'vx'
  | 'vy'
  | 'facing'
  | 'grounded'
  | 'cling'
  | 'aiming'
  | 'aim'
  | 'charging'
  | 'charge'
> {
  alive: boolean
  home: boolean
  footing?: Point
}

export interface Partner {
  seat: number
  pose: PartnerPose
  revealed: number
  silentFor: number
  present: boolean
}

interface Party {
  hosting: boolean
  runsWorld: boolean
  seat: number
  partners: readonly Partner[]
  footing?: Point
}

export interface WorldSnapshot {
  seq: number
  level: string
  hunters: readonly Hunter[]
  eyes: readonly Eye[]
  spiders: readonly Spider[]
  chimes: readonly Chime[]
  ledges: readonly Pick<Ledge, 'state' | 'timer'>[]
  stones: readonly Stone[]
  walls: readonly Pick<Wall, 'state' | 'timer'>[]
}

export interface Game {
  level: Level
  time: number
  status: Status
  statusTime: number
  deaths: number
  player: Player
  hunters: readonly Hunter[]
  eyes: readonly Eye[]
  spiders: readonly Spider[]
  ledges: readonly Ledge[]
  stones: readonly Stone[]
  walls: readonly Wall[]
  pebbles: readonly Pebble[]
  chimes: readonly Chime[]
  waves: readonly Wave[]
  strokes: readonly Stroke[]
  pending: readonly Pending[]
  exitLit: number
  events: readonly GameEvent[]
  party?: Party
}

export interface LevelStart {
  seed: number
  depth: number
  mode: 'descent' | 'random'
}

export interface Member {
  seat: number
  name?: string
}

export type PartyMessage =
  | {
      kind: 'hello'
      version: number
      start?: LevelStart
      pose?: PartnerPose
      name?: string
      seat?: number
    }
  | { kind: 'full' }
  | { kind: 'roster'; members: readonly Member[] }
  | { kind: 'pose'; from: number; pose: PartnerPose }
  | { kind: 'sounds'; from: number; sounds: readonly Sound[] }
  | { kind: 'throw'; from: number; pebble: Pebble }
  | { kind: 'world'; world: WorldSnapshot }
  | { kind: 'advance'; depth: number; won: boolean }
