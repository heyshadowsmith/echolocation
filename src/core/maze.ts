import { unit } from './random'

export type Side = -1 | 1

interface Link {
  a: number
  b: number
  side: Side | 0
}

export interface Grid {
  columns: number
  rows: number
}

export interface Maze extends Grid {
  route: readonly number[]
  links: readonly Link[]
  loops: number
}

interface Plan extends Grid {
  chunks: number
  loops: number
  seed: number
}

const sides: readonly Side[] = [-1, 1]

export const rowOf = (grid: Grid, cell: number): number => Math.floor(cell / grid.columns)
export const columnOf = (grid: Grid, cell: number): number => cell % grid.columns
const sweepOf = (row: number): Side => (row % 2 === 0 ? 1 : -1)

interface Lay {
  columns: number
  start: number
  sweep: Side
  rows: number
}

const layouts = (lay: Lay, left: number): readonly (readonly number[])[] => {
  if (lay.rows === 0) return left === 0 ? [[]] : []
  const room = lay.sweep > 0 ? lay.columns - lay.start : lay.start + 1
  return Array.from({ length: Math.max(0, room - 1) }, (_, index) => index + 2)
    .filter((span) => span <= left)
    .flatMap((span) =>
      layouts(
        {
          ...lay,
          start: lay.start + lay.sweep * (span - 1),
          sweep: -lay.sweep as Side,
          rows: lay.rows - 1,
        },
        left - span,
      ).map((rest) => [span, ...rest]),
    )
}

export const spansOf = (grid: Grid, chunks: number, pick: number): readonly number[] => {
  const lay: Lay = { columns: grid.columns, start: 0, sweep: 1, rows: grid.rows }
  const all = layouts(lay, chunks)
  return all[Math.floor(pick * all.length)] ?? (layouts(lay, 2 * grid.rows)[0] as readonly number[])
}

const routeOf = (grid: Grid, spans: readonly number[]): readonly number[] =>
  spans.reduce<{ cells: readonly number[]; start: number }>(
    (state, span, row) => ({
      cells: [
        ...state.cells,
        ...Array.from(
          { length: span },
          (_, index) => row * grid.columns + state.start + sweepOf(row) * index,
        ),
      ],
      start: state.start + sweepOf(row) * (span - 1),
    }),
    { cells: [], start: 0 },
  ).cells

const linkOf = (grid: Grid, from: number, to: number, side: Side | 0): Link => ({
  a: Math.min(from, to),
  b: Math.max(from, to),
  side: rowOf(grid, from) === rowOf(grid, to) ? 0 : side,
})

const routeLinks = (grid: Grid, route: readonly number[]): readonly Link[] =>
  route
    .slice(1)
    .map((cell, index) =>
      linkOf(grid, route[index] as number, cell, sweepOf(rowOf(grid, route[index] as number))),
    )

const neighbours = (grid: Grid, cell: number): readonly number[] => {
  const column = columnOf(grid, cell)
  const row = rowOf(grid, cell)
  return [
    ...(column > 0 ? [cell - 1] : []),
    ...(column < grid.columns - 1 ? [cell + 1] : []),
    ...(row > 0 ? [cell - grid.columns] : []),
    ...(row < grid.rows - 1 ? [cell + grid.columns] : []),
  ]
}

const sideOf = (links: readonly Link[], match: (link: Link) => boolean): Side | 0 =>
  links.find((link) => link.side !== 0 && match(link))?.side ?? 0

const openSides = (links: readonly Link[], upper: number, lower: number): readonly Side[] => {
  const above = sideOf(links, (link) => link.b === upper)
  const below = sideOf(links, (link) => link.a === lower)
  return sides.filter((side) => side !== above && side !== below && !(upper === 0 && side < 0))
}

const linksTo = (grid: Grid, links: readonly Link[], cell: number, other: number): Link[] => {
  if (rowOf(grid, cell) === rowOf(grid, other)) return [linkOf(grid, cell, other, 0)]
  const upper = Math.min(cell, other)
  const open = openSides(links, upper, Math.max(cell, other))
  return open.slice(0, 1).map((side) => linkOf(grid, cell, other, side))
}

const degreeOf = (links: readonly Link[], cell: number): number =>
  links.filter((link) => link.a === cell || link.b === cell).length

const joined = (route: readonly number[], links: readonly Link[], cell: number): boolean =>
  route.includes(cell) || degreeOf(links, cell) > 0

const attach = (
  grid: Grid,
  state: { route: readonly number[]; links: readonly Link[]; pick: number },
  cell: number,
): readonly Link[] => {
  const { route, links, pick } = state
  const exit = route.at(-1)
  if (joined(route, links, cell)) return links
  const choices = neighbours(grid, cell)
    .filter((other) => other !== exit && joined(route, links, other))
    .flatMap((other) => linksTo(grid, links, cell, other))
  const at = Math.floor(pick * choices.length)
  return [...links, ...choices.slice(at, at + 1)]
}

const cellsOf = (grid: Grid): readonly number[] =>
  Array.from({ length: grid.columns * grid.rows }, (_, cell) => cell)

const grow = (grid: Grid, route: readonly number[], seed: number): readonly Link[] =>
  cellsOf(grid).reduce<readonly Link[]>(
    (links, cell) => attach(grid, { route, links, pick: unit(seed, 131 + cell) }, cell),
    routeLinks(grid, route),
  )

export const deadEndsOf = (maze: Maze): readonly number[] =>
  cellsOf(maze).filter(
    (cell) => cell !== 0 && cell !== maze.route.at(-1) && degreeOf(maze.links, cell) === 1,
  )

const pairsOf = (grid: Grid): readonly (readonly [number, number])[] =>
  cellsOf(grid).flatMap((cell) =>
    neighbours(grid, cell)
      .filter((other) => other > cell)
      .map((other) => [cell, other] as const),
  )

const loop = (maze: Maze, pair: readonly [number, number]): Maze => {
  const [cell, other] = pair
  const exit = maze.route.at(-1)
  const linked = maze.links.some((link) => link.a === cell && link.b === other)
  const added = linksTo(maze, maze.links, cell, other)
  const next = { ...maze, links: [...maze.links, ...added], loops: maze.loops + added.length }
  const fits = !linked && cell !== exit && other !== exit && deadEndsOf(next).length > 0
  return fits ? next : maze
}

const close = (maze: Maze, plan: Plan): Maze =>
  [...pairsOf(maze)]
    .map((pair, index) => ({ pair, order: unit(plan.seed, 700 + index) }))
    .sort((one, two) => one.order - two.order)
    .reduce((built, { pair }) => (built.loops < plan.loops ? loop(built, pair) : built), maze)

export const planMaze = (plan: Plan): Maze => {
  const route = routeOf(plan, spansOf(plan, plan.chunks, unit(plan.seed, 3)))
  const tree = { ...plan, route, links: grow(plan, route, plan.seed), loops: 0 }
  return close(tree, plan)
}

export const stepsFrom = (maze: Maze, start: number): readonly number[] =>
  cellsOf(maze).reduce<readonly number[]>(
    (steps) =>
      steps.map((step, cell) =>
        maze.links
          .filter((link) => link.a === cell || link.b === cell)
          .reduce(
            (best, link) => Math.min(best, (steps[link.a + link.b - cell] as number) + 1),
            step,
          ),
      ),
    cellsOf(maze).map((cell) => (cell === start ? 0 : Infinity)),
  )

export const turnsOf = (maze: Maze): { turns: number; drops: number } => {
  const moves = maze.route.slice(1).map((cell, index) => cell - (maze.route[index] as number))
  const flat = moves.filter((move) => Math.abs(move) === 1)
  return {
    turns: flat.slice(1).filter((move, index) => move !== flat[index]).length,
    drops: moves.filter((move) => Math.abs(move) !== 1).length,
  }
}

export const sweepFor = (maze: Maze, steps: readonly number[], cell: number): Side => {
  if (maze.route.includes(cell)) return sweepOf(rowOf(maze, cell))
  const way = maze.links.find(
    (link) =>
      (link.a === cell || link.b === cell) &&
      steps[link.a + link.b - cell] === (steps[cell] as number) - 1,
  )
  const { a, side } = way as Link
  if (side !== 0) return -side as Side
  return a === cell ? -1 : 1
}

export interface Rewards {
  ends: readonly number[]
  farthest: number
  storms: readonly number[]
  hidden: readonly number[]
}

export const rewardsOf = (maze: Maze, steps: readonly number[]): Rewards => {
  const ends = deadEndsOf(maze)
  const farthest = Math.max(0, ...ends.map((cell) => steps[cell] as number))
  const storms = ends.filter((cell) => steps[cell] === farthest).slice(0, 1)
  return { ends, farthest, storms, hidden: ends.filter((cell) => !storms.includes(cell)) }
}
