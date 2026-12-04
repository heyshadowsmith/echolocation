import type { Piece } from './chunks'
import { columnOf, rowOf, type Maze, type Side } from './maze'
import {
  band,
  boxIn,
  floorAt,
  floorY,
  hole,
  landing,
  landingAt,
  pieceIn,
  holeAt,
  rungRisesAt,
  rungsAt,
  wall,
  wallAt,
  type Frame,
} from './maze-parts'
import type { Box, Platform, Point } from './types'

export interface Room {
  piece: Piece
  width: number
  endY: number
  sweep: Side
  exit?: Box
}

export interface Layout {
  width: number
  height: number
  platforms: readonly Platform[]
  pieces: readonly Piece[]
  exit: Box
  waypoints: readonly Point[]
  itemAt: (cell: number) => Point
  rungRises: readonly number[]
  holes: readonly number[]
}

interface Place {
  x: number
  top: number
  w: number
}

const sides: readonly Side[] = [-1, 1]

const widthsOf = (maze: Maze, rooms: readonly Room[]): readonly number[] =>
  Array.from(
    { length: maze.columns },
    (_, column) =>
      2 * landing +
      Math.max(
        ...rooms.filter((_, cell) => columnOf(maze, cell) === column).map((room) => room.width),
      ),
  )

const startsOf = (widths: readonly number[]): readonly number[] =>
  widths.reduce<readonly number[]>(
    (starts, width, index) => [...starts, (starts[index] as number) + width + wall],
    [wall],
  )

const frameOf = (place: Place, room: Room, exit: boolean): Frame => {
  const span = place.w - landing * (exit ? 1 : 2)
  const shifted = exit && room.sweep < 0 ? 0 : landing
  return { dx: place.x + shifted, dy: place.top, span, flip: room.sweep < 0 }
}

const landingX = (place: Place, side: Side): number =>
  side < 0 ? place.x : place.x + place.w - landing

const fillOf = (room: Room, frame: Frame): Piece => ({
  ...room.piece,
  platforms: [
    ...room.piece.platforms,
    ...(frame.span > room.width
      ? [floorAt(room.width, room.endY, frame.span - room.width, 0)]
      : []),
  ],
})

const wallsOf = (maze: Maze, placeOf: (cell: number) => Place): readonly Platform[] =>
  Array.from({ length: maze.rows * maze.columns }, (_, cell) => cell)
    .filter((cell) => columnOf(maze, cell) < maze.columns - 1)
    .flatMap((cell) =>
      wallAt(
        placeOf(cell + 1).x - wall,
        placeOf(cell).top,
        maze.links.some((link) => link.a === cell && link.b === cell + 1),
      ),
    )

const holeX = (place: Place, side: Side): number => landingX(place, side) + hole.at

export const layOut = (maze: Maze, rooms: readonly Room[]): Layout => {
  const widths = widthsOf(maze, rooms)
  const starts = startsOf(widths)
  const exitCell = maze.route.at(-1) as number
  const placeOf = (cell: number): Place => ({
    x: starts[columnOf(maze, cell)] as number,
    top: rowOf(maze, cell) * band,
    w: widths[columnOf(maze, cell)] as number,
  })
  const roomOf = (cell: number): Room => rooms[cell] as Room
  const frames = rooms.map((room, cell) => frameOf(placeOf(cell), room, cell === exitCell))
  const pieces = rooms.map((room, cell) =>
    pieceIn(frames[cell] as Frame, fillOf(room, frames[cell] as Frame)),
  )
  const landings = rooms.flatMap((room, cell) =>
    sides
      .filter((side) => !(cell === exitCell && side === room.sweep))
      .flatMap((side) =>
        landingAt(
          landingX(placeOf(cell), side),
          placeOf(cell).top,
          maze.links.some((link) => link.a === cell && link.side === side),
        ),
      ),
  )
  const shafts = maze.links.filter((link) => link.side !== 0)
  const rungs = shafts.flatMap((link) =>
    rungsAt(holeX(placeOf(link.a), link.side as Side), placeOf(link.b).top),
  )
  const drops = maze.route
    .slice(1)
    .map((cell, index) => ({ from: maze.route[index] as number, cell }))
    .filter(({ from, cell }) => rowOf(maze, from) !== rowOf(maze, cell))
    .map(({ from }) => ({
      x: holeX(placeOf(from), roomOf(from).sweep) + hole.w / 2,
      y: placeOf(from).top + floorY,
    }))
  const exit = boxIn(frames[exitCell] as Frame, roomOf(exitCell).exit as Box)
  return {
    width: starts.at(-1) as number,
    height: maze.rows * band,
    platforms: [...landings, ...wallsOf(maze, placeOf), ...rungs],
    pieces,
    exit,
    waypoints: [...drops, { x: exit.x + exit.w / 2, y: exit.y + exit.h }],
    rungRises: shafts.flatMap((link) =>
      rungRisesAt(holeX(placeOf(link.a), link.side as Side), placeOf(link.b).top),
    ),
    holes: shafts.map((link) => holeAt(landingX(placeOf(link.a), link.side as Side), 0)),
    itemAt: (cell) => ({
      x: landingX(placeOf(cell), roomOf(cell).sweep) + landing / 2,
      y: placeOf(cell).top + floorY - 20,
    }),
  }
}
