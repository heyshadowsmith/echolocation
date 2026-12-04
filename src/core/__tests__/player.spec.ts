import { describe, expect, it } from 'vitest'
import { createPlayer, stepPlayer, type PlayerStep } from '../player'
import type { Controls, Platform, Player } from '../types'
import { idle } from './fixtures'

const floor: Platform = { x: 0, y: 500, w: 1000, h: 100, mat: 'stone' }
const moss: Platform = { x: 0, y: 500, w: 1000, h: 100, mat: 'moss' }
const wall: Platform = { x: 300, y: 0, w: 20, h: 500, mat: 'stone' }
const leftWall: Platform = { x: 60, y: 0, w: 20, h: 500, mat: 'stone' }
const ceiling: Platform = { x: 0, y: 400, w: 1000, h: 20, mat: 'stone' }
const spikes: Platform = { x: 0, y: 500, w: 1000, h: 30, mat: 'hazard' }

const right: Controls = { ...idle, right: true }
const left: Controls = { ...idle, left: true }
const jump: Controls = { ...idle, jump: true }

interface Run {
  player: Player
  steps: readonly PlayerStep[]
}

const play = (player: Player, platforms: readonly Platform[], inputs: readonly Controls[]): Run =>
  inputs.reduce<Run>(
    (state, controls) => {
      const step = stepPlayer(state.player, controls, platforms, 1 / 60)
      return { player: step.player, steps: [...state.steps, step] }
    },
    { player, steps: [] },
  )

const repeat = (controls: Controls, frames: number): readonly Controls[] =>
  Array.from({ length: frames }, () => controls)

const standing = (platforms: readonly Platform[] = [floor]): Player =>
  play(createPlayer({ x: 100, y: 470 }), platforms, repeat(idle, 10)).player

const sounds = (run: Run) => run.steps.flatMap((step) => step.sounds)

describe('createPlayer', () => {
  it('starts still and in the air at the spawn point', () => {
    const player = createPlayer({ x: 5, y: 6 })
    expect([player.x, player.y, player.vx, player.grounded, player.ground]).toStrictEqual([
      5,
      6,
      0,
      false,
      'air',
    ])
  })
})

describe('stepPlayer', () => {
  it('stands on stone', () => {
    const player = standing()
    expect([player.grounded, player.ground, player.y]).toStrictEqual([true, 'stone', 470])
  })

  it('stands on moss', () => {
    expect(standing([moss]).ground).toBe('moss')
  })

  it('falls through a hazard, which is not solid', () => {
    const player = play(createPlayer({ x: 100, y: 470 }), [spikes], repeat(idle, 10)).player
    expect(player.y).toBeGreaterThan(470)
  })

  it('runs right and faces right', () => {
    const player = play(standing(), [floor], repeat(right, 30)).player
    expect([player.vx, player.facing]).toStrictEqual([230, 1])
  })

  it('runs left and faces left', () => {
    const player = play(standing(), [floor], repeat(left, 30)).player
    expect([player.vx, player.facing]).toStrictEqual([-230, -1])
  })

  it('keeps its facing when it stops', () => {
    const player = play(standing(), [floor], [...repeat(left, 30), ...repeat(idle, 30)]).player
    expect([player.vx, player.facing]).toStrictEqual([0, -1])
  })

  it('stops at a wall on the right', () => {
    const player = play(standing([floor, wall]), [floor, wall], repeat(right, 90)).player
    expect([player.x, player.vx]).toStrictEqual([282, 0])
  })

  it('runs up a wall a little when it runs fast into it, one time until it lands', () => {
    const heights = play(
      standing([floor, wall]),
      [floor, wall],
      [...repeat(right, 120), ...repeat(idle, 90)],
    ).steps.map((step) => step.player.y)
    const top = Math.min(...heights)
    const runs = heights.filter((y, at) => y < (heights[at - 1] ?? y) - 5).length
    expect([top < 470 - 40, top > 470 - 120, runs > 0, heights.at(-1)]).toStrictEqual([
      true,
      true,
      true,
      470,
    ])
  })

  it('does not run up a wall from a slow start', () => {
    const near = { ...standing([floor, wall]), x: 280 }
    const heights = play(near, [floor, wall], repeat(right, 60)).steps.map((step) => step.player.y)
    expect(Math.min(...heights)).toBe(470)
  })

  it('stops at a wall on the left', () => {
    const player = play(standing([floor, leftWall]), [floor, leftWall], repeat(left, 60)).player
    expect([player.x, player.vx]).toStrictEqual([80, 0])
  })

  it('jumps from the ground', () => {
    const run = play(standing(), [floor], [jump])
    expect([run.steps[0]?.jumped, run.player.vy < 0]).toStrictEqual([true, true])
  })

  it('does not jump again while the key is held', () => {
    const run = play(standing(), [floor], repeat(jump, 40))
    expect(run.steps.filter((step) => step.jumped)).toHaveLength(1)
  })

  it('jumps lower when the key is released early', () => {
    const high = play(standing(), [floor], repeat(jump, 12)).player
    const low = play(standing(), [floor], [...repeat(jump, 4), ...repeat(idle, 8)]).player
    expect(low.y).toBeGreaterThan(high.y)
  })

  it('hits its head on a ceiling', () => {
    const run = play(standing([floor, ceiling]), [floor, ceiling], repeat(jump, 6))
    expect(run.player.y).toBeGreaterThanOrEqual(420)
  })

  it('jumps a moment after it leaves a ledge', () => {
    const ledge: Platform = { x: 0, y: 500, w: 130, h: 100, mat: 'stone' }
    const start = play(standing([ledge]), [ledge], repeat(right, 12)).player
    const run = play(start, [ledge], [...repeat(right, 2), jump])
    expect(run.steps.some((step) => step.jumped)).toBe(true)
  })

  it('jumps when the key is pressed just before it lands, after its flap', () => {
    const air = { ...createPlayer({ x: 100, y: 440 }), flapped: true }
    const run = play(air, [floor], [...repeat(idle, 8), jump, ...repeat(jump, 6)])
    expect(run.steps.some((step) => step.jumped)).toBe(true)
  })

  it('flaps once in the air, with a soft hop and a sound', () => {
    const jumped = play(standing(), [floor], repeat(jump, 12))
    const run = play(jumped.player, [floor], [idle, jump, idle, jump])
    const flaps = run.steps.filter((step) => step.flapped)
    expect([
      flaps.length,
      run.steps[1]?.player.vy,
      sounds(run).map((sound) => sound.verb),
    ]).toStrictEqual([1, -540 + 35, ['flap']])
  })

  it('keeps the full hop of a flap when the key is let go', () => {
    const jumped = play(standing(), [floor], repeat(jump, 12))
    const run = play(jumped.player, [floor], [idle, jump, idle, idle])
    expect(run.steps[3]?.player.vy).toBe(-540 + 35 * 3)
  })

  it('flaps after it walks off a ledge', () => {
    const ledge: Platform = { x: 0, y: 500, w: 120, h: 100, mat: 'stone' }
    const off = play(standing([ledge]), [ledge], repeat(right, 20))
    const run = play(off.player, [ledge], [jump])
    expect([off.player.grounded, run.steps[0]?.flapped]).toStrictEqual([false, true])
  })

  it('can flap again after it lands', () => {
    const air = { ...createPlayer({ x: 100, y: 440 }), flapped: true }
    const landed = play(air, [floor], repeat(idle, 30)).player
    const run = play(landed, [floor], [...repeat(jump, 12), idle, jump])
    expect([landed.flapped, run.steps.some((step) => step.flapped)]).toStrictEqual([false, true])
  })

  it('slides slowly down a wall that it pushes into', () => {
    const air = { ...createPlayer({ x: 282, y: 300 }), vy: 600 }
    const run = play(air, [floor, wall], repeat(right, 5))
    expect([run.player.vy, run.player.cling]).toStrictEqual([60, 1])
  })

  it('kicks from a slow cling, and lets go of a wall when it stops pushing', () => {
    const air = { ...createPlayer({ x: 282, y: 300 }), vy: 600 }
    const clinging = play(air, [floor, wall], repeat(right, 10)).player
    const kicked = stepPlayer(clinging, { ...right, jump: true }, [floor, wall], 1 / 60)
    const released = stepPlayer(clinging, idle, [floor, wall], 1 / 60).player
    expect([kicked.kicked, released.cling]).toStrictEqual([true, 0])
  })

  it('stops clinging when it lands', () => {
    const air = { ...createPlayer({ x: 282, y: 440 }), vy: 600 }
    expect(play(air, [floor, wall], repeat(right, 90)).player.cling).toBe(0)
  })

  it('kicks up and away from a wall while it falls, with a tap on the wall', () => {
    const air = { ...createPlayer({ x: 282, y: 300 }), vy: 300, flapped: true }
    const step = stepPlayer(air, { ...right, jump: true }, [floor, wall], 1 / 60)
    expect([
      step.kicked,
      step.player.vx,
      step.player.vy,
      step.player.flapped,
      step.sounds.map((sound) => [sound.verb, sound.surface]),
    ]).toStrictEqual([true, -270, -620 + 35, false, [['landing', 'stone']]])
  })

  it('flaps instead of kicking while it still rises beside a wall', () => {
    const air = { ...createPlayer({ x: 282, y: 300 }), vy: -100 }
    const step = stepPlayer(air, { ...right, jump: true }, [floor, wall], 1 / 60)
    expect([step.kicked, step.flapped]).toStrictEqual([false, true])
  })

  it('kicks off a wall on its left too, and holds its course for a moment', () => {
    const air = { ...createPlayer({ x: 81, y: 300 }), vy: 300 }
    const kicked = stepPlayer(air, { ...left, jump: true }, [floor, leftWall], 1 / 60).player
    const run = play(kicked, [floor, leftWall], repeat(left, 6))
    expect([kicked.vx, run.player.vx]).toStrictEqual([270, 270])
  })

  it('kicks off moss without a sound', () => {
    const mossWall: Platform = { ...wall, mat: 'moss' }
    const air = { ...createPlayer({ x: 282, y: 300 }), vy: 300 }
    const step = stepPlayer(air, { ...right, jump: true }, [floor, mossWall], 1 / 60)
    expect(step.sounds.map((sound) => sound.surface)).toStrictEqual(['moss'])
  })

  it('walks without a sound on stone', () => {
    expect(sounds(play(standing(), [floor], repeat(right, 120)))).toStrictEqual([])
  })

  it('walks without a sound on moss', () => {
    expect(sounds(play(standing([moss]), [moss], repeat(right, 120)))).toStrictEqual([])
  })

  it('makes a landing sound that grows with the fall', () => {
    const low = sounds(play(createPlayer({ x: 100, y: 468 }), [floor], repeat(idle, 40)))
    const high = sounds(play(createPlayer({ x: 100, y: 100 }), [floor], repeat(idle, 60)))
    expect([low, high.map((sound) => sound.verb)]).toStrictEqual([[], ['landing']])
    expect(high[0]?.intensity).toBeGreaterThan(0.3)
  })
})

describe('the movement contract', () => {
  it('reports each decision that breaks the contract, and keeps the wanderer still', () => {
    const lost = { ...standing(), vy: NaN, buffer: NaN }
    const step = stepPlayer(lost, { ...right, jump: true }, [floor, wall], 0)
    const operations = step.faults.map((fault) => fault.split(':', 1)[0])
    expect(operations).toStrictEqual([
      'steer',
      'count_grace',
      'cut_jump',
      'take_off',
      'fall',
      'grip_wall',
      'run_up_wall',
      'land',
    ])
  })
})
