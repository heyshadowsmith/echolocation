import { Arguments } from '../contracts/echoes/echoes.generated'
import { revealTime } from '../acts'
import { describe, expect, it } from 'vitest'
import { revealCave } from '../reveal'
import type { Level } from '../types'
import { idle, room, run, settled } from './fixtures'

const level: Level = {
  ...room,
  eyes: [{ x: 200, y: 488, minX: 40, maxX: 400 }],
  spiders: [{ x: 960, y: 200, side: 1, minY: 100, maxY: 400 }],
}
const game = { ...settled(level), time: 0, strokes: [] }
const revealed = revealCave(game)

describe('revealCave', () => {
  it('draws only the surfaces that face the open cave', () => {
    const floor = revealed.strokes.filter((stroke) => stroke.y1 === 500 && stroke.ny === -1)
    const buried = revealed.strokes.filter((stroke) => stroke.y1 === 600 || stroke.x1 === 0)
    expect([floor.length > 10, buried]).toStrictEqual([true, []])
  })

  it('spreads from the exit, reaching the whole cave in 2 seconds and staying', () => {
    const borns = revealed.strokes.map((stroke) => stroke.born)
    expect([
      Math.min(...borns) < 0.2,
      Math.max(...borns) <= 2,
      revealed.strokes.every(
        (stroke) => stroke.lasts === Arguments.outputs.sweep_cave.sweep.sweeps_the_whole_cave.lasts,
      ),
    ]).toStrictEqual([true, true, true])
  })

  it('shows every creature and chime', () => {
    const seen = [
      ...revealed.hunters,
      ...revealed.eyes,
      ...revealed.spiders,
      ...revealed.chimes,
    ].map((thing) => thing.revealed)
    expect(new Set(seen)).toStrictEqual(new Set([revealTime]))
  })

  it('reports a cave it cannot measure, and still draws it', () => {
    const lost = revealCave({ ...game, level: { ...level, exit: { ...level.exit, x: NaN } } })
    expect([
      lost.strokes.length > 0,
      lost.events.filter((event) => event.kind === 'violation').length,
    ]).toStrictEqual([true, 1])
  })

  it('draws the cave when the wanderer reaches the threshold', () => {
    const atExit = { ...game, player: { ...game.player, x: 910, y: 470 } }
    const escaped = run(atExit, idle, 1)
    expect([escaped.status, escaped.strokes.length > 50]).toStrictEqual(['escaped', true])
  })
})
