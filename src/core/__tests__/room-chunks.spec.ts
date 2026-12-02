import { describe, expect, it } from 'vitest'
import { tunings as sound } from '../acoustics.tunings'
import { tunings as moves } from '../movement.tunings'
import { generateLevel } from '../generator'
import { mix } from '../random'
import {
  bridgeChunk,
  cacheChunk,
  darkChunk,
  denChunk,
  hallChunk,
  lockChunk,
  lureChunk,
} from '../room-chunks'
import type { Platform } from '../types'

const roll = { seed: 5, hard: 1, height: 1300 }
const cursor = { x: 1000, y: 900 }
const jump = moves.jumpRise ** 2 / (2 * moves.gravity)
const reach = sound.radius.tap + 16
const head = 15

describe('a cache', () => {
  const cache = cacheChunk(cursor, roll)
  const floor = cache.platforms[0] as Platform
  const shelf = cache.platforms[1] as Platform
  const wall = cache.walls[0] as Platform
  const stone = cache.stones[0] as { x: number; y: number }

  it('raises its nook within one jump of the floor', () => {
    expect(floor.y - shelf.y < jump).toBe(true)
  })

  it('closes its nook with a hollow wall, and keeps its echo stone on the shelf inside', () => {
    expect([
      wall.mat,
      wall.y + wall.h,
      stone.x > wall.x + wall.w && stone.x < shelf.x + shelf.w,
      stone.y < shelf.y,
    ]).toStrictEqual(['hollow', shelf.y, true, true])
  })
})

describe('a chime lock', () => {
  const lock = lockChunk(cursor, roll)
  const bells = lock.chimes
  const floor = lock.platforms[0] as Platform

  it('hangs each bell in reach of a tap from right under it, and the other bells out of reach', () => {
    const heard = bells.map((bell) =>
      bells.map((other) => Math.hypot(other.x - bell.x, other.y - (floor.y - head)) <= reach),
    )
    expect(heard).toStrictEqual([
      [true, false, false],
      [false, true, false],
      [false, false, true],
    ])
  })

  it('closes the way with a gate from the ceiling to the floor, after the last bell', () => {
    const gate = lock.locks[0]?.gate as Platform
    expect([
      gate.y + gate.h,
      gate.x > (bells.at(-1)?.x ?? 0),
      lock.platforms.includes(gate),
    ]).toStrictEqual([floor.y, true, true])
  })

  it('orders all of its bells', () => {
    expect([...(lock.locks[0]?.order ?? [])].sort((a, b) => a - b)).toStrictEqual([0, 1, 2])
  })
})

describe('rooms with hunters', () => {
  it('put the eye of a den in the corridor of its hunter', () => {
    const den = denChunk(cursor, roll)
    const hunter = den.enemies[0]
    const eye = den.eyes[0]
    expect([
      eye !== undefined && hunter !== undefined && eye.x >= hunter.minX && eye.x <= hunter.maxX,
    ]).toStrictEqual([true])
  })

  it('wait with the hunter of a bridge on the floor past the crumbling ledges', () => {
    const bridge = bridgeChunk(cursor, roll)
    const floor = bridge.path.at(-1) as Platform
    const hunter = bridge.enemies[0]
    expect([hunter?.minX, hunter?.y]).toStrictEqual([floor.x, floor.y - 40])
  })

  it('drop the corridor of a lure below its entry, and lift its exit back up', () => {
    const lure = lureChunk(cursor, roll)
    const [entry, corridor, exit] = lure.path as readonly [Platform, Platform, Platform]
    expect([corridor.y - entry.y, corridor.y - exit.y, lure.enemies[0]?.y]).toStrictEqual([
      90,
      90,
      corridor.y - 40,
    ])
  })
})

describe('rooms of sound', () => {
  it('cover the floor of an echo hall with the hall', () => {
    const hall = hallChunk(cursor, roll)
    const box = hall.halls[0]
    expect([box?.x, box?.w, (box?.y ?? 0) + (box?.h ?? 0)]).toStrictEqual([
      cursor.x,
      hall.end.x - cursor.x,
      cursor.y,
    ])
  })

  it('cover each step of a dark run with the dark', () => {
    const dark = darkChunk(cursor, roll)
    expect(dark.darks[0]).toStrictEqual({ x: cursor.x, y: 0, w: dark.end.x - cursor.x, h: 1300 })
  })
})

describe('generated caverns', () => {
  const levels = Array.from({ length: 24 }, (_, index) => generateLevel(mix(77, index), 6))

  it('point each lock at its own bells and gate', () => {
    const wrong = levels.flatMap((cavern) =>
      cavern.locks.filter(
        (lock) =>
          !cavern.platforms.includes(lock.gate) ||
          lock.bells.some((bell) => cavern.chimes[bell] === undefined),
      ),
    )
    expect([levels.some((cavern) => cavern.locks.length > 0), wrong]).toStrictEqual([true, []])
  })

  it('hide echo stones in some caverns', () => {
    expect(levels.some((cavern) => cavern.stones.length > 0)).toBe(true)
  })
})
