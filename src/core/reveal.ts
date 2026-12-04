import { revealTime } from './acts'
import { runOperation } from './contracts/echoes/echoes.generated'
import { tunings } from './echoes.tunings'
import { echoes } from './echoes'
import { faultOf } from './faults'
import { distance, noise } from './geometry'
import type { Game, Platform, Point, Stroke } from './types'

const piece = 32
const probe = 3

interface Edge {
  from: Point
  to: Point
  nx: number
  ny: number
}

const edgesOf = (box: Platform): readonly Edge[] => {
  const right = box.x + box.w
  const bottom = box.y + box.h
  return [
    { from: { x: box.x, y: box.y }, to: { x: right, y: box.y }, nx: 0, ny: -1 },
    { from: { x: box.x, y: bottom }, to: { x: right, y: bottom }, nx: 0, ny: 1 },
    { from: { x: box.x, y: box.y }, to: { x: box.x, y: bottom }, nx: -1, ny: 0 },
    { from: { x: right, y: box.y }, to: { x: right, y: bottom }, nx: 1, ny: 0 },
  ]
}

const piecesOf = (edge: Edge): readonly Edge[] => {
  const count = Math.max(1, Math.round(distance(edge.from, edge.to) / piece))
  const at = (step: number): Point => ({
    x: edge.from.x + ((edge.to.x - edge.from.x) * step) / count,
    y: edge.from.y + ((edge.to.y - edge.from.y) * step) / count,
  })
  return Array.from({ length: count }, (_, step) => ({ ...edge, from: at(step), to: at(step + 1) }))
}

const inside = (point: Point, box: Platform): boolean =>
  point.x > box.x && point.x < box.x + box.w && point.y > box.y && point.y < box.y + box.h

const facesTheAir = (edge: Edge, game: Game): boolean => {
  const out = {
    x: (edge.from.x + edge.to.x) / 2 + edge.nx * probe,
    y: (edge.from.y + edge.to.y) / 2 + edge.ny * probe,
  }
  const { width, height, platforms } = game.level
  const inCave = out.x > 0 && out.x < width && out.y > 0 && out.y < height
  return inCave && platforms.every((box) => !inside(out, box))
}

interface Surface extends Edge {
  mat: Platform['mat']
  reach: number
}

const surfacesOf = (game: Game, exit: Point): readonly Surface[] =>
  game.level.platforms.flatMap((box) =>
    edgesOf(box)
      .flatMap(piecesOf)
      .filter((edge) => facesTheAir(edge, game))
      .map((edge) => ({
        ...edge,
        mat: box.mat,
        reach: distance(exit, {
          x: (edge.from.x + edge.to.x) / 2,
          y: (edge.from.y + edge.to.y) / 2,
        }),
      })),
  )

export const sweepOf = (farthest: number) => {
  const result = runOperation(echoes, 'sweep_cave', { farthest })
  return result.ok
    ? { value: result.value, faults: [] }
    : {
        value: { speed: tunings.waveSpeed, lasts: tunings.sweep.lasts },
        faults: [faultOf('sweep_cave', result.failures)],
      }
}

export interface Light {
  speed: number
  lasts: number
}

export const farthestFrom = (game: Game, center: Point): number =>
  Math.max(0, ...surfacesOf(game, center).map((surface) => surface.reach))

export const lightFrom = (game: Game, center: Point, light: Light, radius = Infinity): Game => {
  const surfaces = surfacesOf(game, center).filter(
    (surface) => radius === Infinity || surface.reach <= radius,
  )
  const strokes = surfaces.map<Stroke>((surface) => ({
    x1: surface.from.x,
    y1: surface.from.y,
    x2: surface.to.x,
    y2: surface.to.y,
    mat: surface.mat,
    born: game.time + surface.reach / light.speed,
    lasts: light.lasts,
    seed: noise(surface.from.x * 0.37 + surface.from.y * 1.91),
    nx: surface.nx,
    ny: surface.ny,
  }))
  return { ...game, strokes: [...game.strokes, ...strokes] }
}

export const showAll = (game: Game): Game => {
  const shown = { revealed: revealTime }
  return {
    ...game,
    hunters: game.hunters.map((hunter) => ({ ...hunter, ...shown })),
    eyes: game.eyes.map((eye) => ({ ...eye, ...shown })),
    spiders: game.spiders.map((spider) => ({ ...spider, ...shown })),
    chimes: game.chimes.map((chime) => ({ ...chime, ...shown })),
    stones: game.stones.map((stone) => ({ ...stone, ...shown })),
    flares: game.flares.map((flare) => ({ ...flare, ...shown })),
  }
}
