import { describe, expect, it } from 'vitest'
import { branchKind, buildCavern, checkMaze, generateLevel, mazeSize } from '../generator'
import { deadEndsOf, planMaze, spansOf, stepsFrom, turnsOf } from '../maze'
import { band, floorY, stairsTo } from '../maze-parts'
import { mix } from '../random'

const seeds = Array.from({ length: 24 }, (_, index) => mix(2026, index))
const deep = { columns: 5, rows: 4, chunks: 12, loops: 3 }
const mazes = seeds.map((seed) => planMaze({ ...deep, seed }))

describe('planMaze', () => {
  it('winds the way to the exit back and forth, one row down at a time', () => {
    expect(new Set(mazes.map((maze) => JSON.stringify(turnsOf(maze))))).toStrictEqual(
      new Set([JSON.stringify({ turns: 3, drops: 3 })]),
    )
  })

  it('puts as many cells on the way to the exit as the cavern has chunks', () => {
    expect(new Set(mazes.map((maze) => maze.route.length))).toStrictEqual(new Set([12]))
  })

  it('joins each cell to the spawn', () => {
    const lost = mazes.filter((maze) => stepsFrom(maze, 0).some((step) => !Number.isFinite(step)))
    expect(lost).toStrictEqual([])
  })

  it('leaves dead ends off the way to the exit', () => {
    expect(mazes.every((maze) => deadEndsOf(maze).length > 0)).toBe(true)
  })

  it('adds loops to a deep maze, and none to a shallow one', () => {
    const shallow = planMaze({ ...deep, loops: 0, seed: 5 })
    expect([
      mazes.every((maze) => maze.links.length === 19 + maze.loops),
      mazes.some((maze) => maze.loops === 3),
      shallow.links.length,
    ]).toStrictEqual([true, true, 19])
  })

  it('stacks no shaft on the shaft above it', () => {
    const stacked = mazes.flatMap((maze) =>
      maze.links.filter(
        (link) =>
          link.side !== 0 &&
          maze.links.some((above) => above.b === link.a && above.side === link.side),
      ),
    )
    expect(stacked).toStrictEqual([])
  })

  it('keeps the shaft under the spawn away from the spawn', () => {
    const under = mazes.flatMap((maze) =>
      maze.links.filter((link) => link.a === 0 && link.side === -1),
    )
    expect(under).toStrictEqual([])
  })

  it('lays two cells in each row when no other way fits the chunks', () => {
    expect(spansOf({ columns: 4, rows: 3 }, 99, 0.5)).toStrictEqual([2, 2, 2])
  })
})

describe('the maze of a cavern', () => {
  const caverns = seeds.flatMap((seed) => [1, 3, 6].map((depth) => buildCavern(seed, depth)))

  it('grows with depth', () => {
    expect([1, 3, 4, 5].map((depth) => mazeSize(depth))).toStrictEqual([
      { columns: 4, rows: 2, loops: 0 },
      { columns: 4, rows: 3, loops: 1 },
      { columns: 5, rows: 3, loops: 2 },
      { columns: 5, rows: 4, loops: 3 },
    ])
  })

  it('stacks one band of rock and air for each row', () => {
    expect([1, 3, 6].map((depth) => generateLevel(42, depth).height)).toStrictEqual([
      2 * band,
      3 * band,
      4 * band,
    ])
  })

  it('places one storm in each cavern, on the floor of a dead end', () => {
    const storms = caverns.map((cavern) => cavern.level.storms.map((storm) => storm.y % band))
    expect(new Set(storms.map((ys) => JSON.stringify(ys)))).toStrictEqual(
      new Set([JSON.stringify([floorY - 20])]),
    )
  })

  it('hides more echo stones than its chunks hold, in its dead ends', () => {
    const floored = caverns.map(
      (cavern) => cavern.level.stones.filter((stone) => stone.y % band === floorY - 20).length,
    )
    expect(floored.some((count) => count > 0)).toBe(true)
  })

  it('fills each cell off the way with a chunk that can be crossed both ways', () => {
    const kinds = new Set(
      seeds.flatMap((seed) => [1, 2, 3].map((cell) => branchKind(seed, 6, cell))),
    )
    expect(
      [...kinds].every((kind) =>
        ['run', 'moss', 'chasm', 'eye', 'fork', 'hall', 'cache'].includes(kind),
      ),
    ).toBe(true)
  })

  it('keeps each cavern inside the maze rules of the contract', () => {
    expect(caverns.flatMap((cavern) => cavern.level.faults)).toStrictEqual([])
  })

  it('reports a maze that breaks the cavern contract', () => {
    const faults = checkMaze({
      chunks: 5,
      route: 4,
      rows: 2,
      turns: 1,
      drops: 1,
      cells: 8,
      reached: 8,
      links: 7,
      loops: 0,
      planned: 0,
      dead_ends: 0,
      stones: 0,
      storms: 0,
      storm_steps: 0,
      farthest_steps: 0,
      stair_rises: [],
      rung_rises: [],
      holes: [],
    })
    expect(faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual(['check_maze'])
  })
})

describe('stairsTo', () => {
  it('climbs back to the floor in steps that one jump climbs', () => {
    expect(stairsTo({ x: 0, y: 960 }, 780).rises).toStrictEqual([90, 90])
  })

  it('walks down to the floor, and adds nothing on the floor', () => {
    expect([
      stairsTo({ x: 0, y: 690 }, 780).rises,
      stairsTo({ x: 0, y: 780 }, 780).rises,
    ]).toStrictEqual([[-90], []])
  })
})
