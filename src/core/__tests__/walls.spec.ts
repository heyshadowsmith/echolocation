import { describe, expect, it } from 'vitest'
import { createPlayer } from '../player'
import type { Platform, Player } from '../types'
import { moveBody, wallBeside } from '../walls'

const sliver: Platform = { x: 140, y: 0, w: 0, h: 500, mat: 'stone' }
const floating: Player = { ...createPlayer({ x: 100, y: 100 }), vx: 60 }

describe('the collision contract', () => {
  it('reports a solid with no width, and leaves the body where it moved', () => {
    const moved = moveBody(floating, [sliver], 0.5)
    expect([moved.value.x, moved.faults.map((fault) => fault.split(':', 1)[0])]).toStrictEqual([
      130,
      ['collide'],
    ])
  })

  it('reports a wanderer that is neither standing nor in the air', () => {
    const unsure = { ...floating, grounded: undefined } as unknown as Player
    const wall = wallBeside(unsure, [])
    expect([wall.value.side, wall.faults.map((fault) => fault.split(':', 1)[0])]).toStrictEqual([
      0,
      ['find_wall'],
    ])
  })
})
