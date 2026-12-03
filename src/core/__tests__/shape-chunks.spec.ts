import { describe, expect, it } from 'vitest'
import { tunings as moves } from '../movement.tunings'
import {
  cathedralChunk,
  detourChunk,
  downFinale,
  forkChunk,
  galleryChunk,
  rightFinale,
  upFinale,
} from '../shape-chunks'
import type { Platform } from '../types'

const roll = { seed: 5, hard: 1, height: 1300 }
const cursor = { x: 1000, y: 900 }
const jump = moves.jumpRise ** 2 / (2 * moves.gravity)
const rises = (steps: readonly Platform[], from: number) =>
  steps.map((step, index) => (steps[index - 1]?.y ?? from) - step.y)

describe('a fork', () => {
  const fork = forkChunk(cursor, roll)
  const pads = fork.platforms.slice(1)

  it('lifts its high route within one jump of the floor, with short gaps', () => {
    const gaps = pads
      .slice(1)
      .map((pad, index) => pad.x - ((pads[index]?.x ?? 0) + (pads[index]?.w ?? 0)))
    expect([cursor.y - (pads[0]?.y ?? 0) < jump, gaps.every((gap) => gap <= 130)]).toStrictEqual([
      true,
      true,
    ])
  })

  it('rolls an eye along its low route', () => {
    const eye = fork.eyes[0]
    expect([
      eye !== undefined && eye.minX >= cursor.x,
      eye !== undefined && eye.maxX <= fork.end.x,
    ]).toStrictEqual([true, true])
  })
})

describe('a detour', () => {
  const detour = detourChunk(cursor, roll)
  const steps = detour.platforms.slice(1, 4)
  const shelf = detour.platforms[4] as Platform

  it('climbs back over the floor in steps that one jump can reach, to a dead end', () => {
    expect([
      rises([...steps, shelf], cursor.y).every((rise) => rise <= jump && rise > 0),
      shelf.x < (steps.at(-1)?.x ?? 0),
    ]).toStrictEqual([true, true])
  })

  it('hides an echo stone at the dead end', () => {
    const stone = detour.stones[0]
    expect([
      stone !== undefined && stone.y < shelf.y,
      stone !== undefined && stone.x < shelf.x + shelf.w,
    ]).toStrictEqual([true, true])
  })
})

describe('anchor rooms', () => {
  it('raise the pillars of a cathedral within one jump, under a vault, in an echo hall', () => {
    const cathedral = cathedralChunk(cursor, roll)
    expect([
      rises(cathedral.path, cursor.y).every((rise) => rise <= jump),
      cathedral.halls.length,
    ]).toStrictEqual([true, 1])
  })

  it('hide one echo stone behind three hollow walls in a gallery', () => {
    const gallery = galleryChunk(cursor, roll)
    expect([
      gallery.walls.length,
      gallery.stones.length,
      gallery.walls.every((wall) => wall.mat === 'hollow'),
    ]).toStrictEqual([3, 1, true])
  })
})

describe('exits', () => {
  it('stand at the right end, on top of a climb, or at the bottom of a drop', () => {
    const right = rightFinale(cursor, roll)
    const up = upFinale(cursor, roll)
    const down = downFinale(cursor, roll)
    expect([
      Math.abs(right.exit.y + right.exit.h - cursor.y) <= 70,
      up.exit.y + up.exit.h < cursor.y - 200,
      down.exit.y + down.exit.h > cursor.y + 200,
    ]).toStrictEqual([true, true, true])
  })
})
