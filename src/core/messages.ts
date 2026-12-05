import type { LevelStart, PartnerPose, Pebble, Sound, WorldSnapshot } from './types'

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
  | { kind: 'stomp'; from: number; x: number; y: number; fall: number }
  | { kind: 'world'; world: WorldSnapshot }
  | { kind: 'advance'; depth: number; won: boolean }
