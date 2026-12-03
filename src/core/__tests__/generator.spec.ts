import { describe, expect, it } from 'vitest'
import { chasmChunk, climbChunk, descendChunk, ledgeChunk, level } from '../chunks'
import { shaftChunk, towerChunk, wellChunk } from '../wall-chunks'
import { tunings } from '../movement.tunings'
const moves = {
  jumpSpeed: tunings.jumpRise,
  flapSpeed: tunings.flapRise,
  runSpeed: tunings.run.speed,
  gravity: tunings.gravity,
}
import { checkExit, checkPiece, chunkCount, chunkKind, generateLevel, keyFor } from '../generator'
import { between, mix, unit } from '../random'
import type { Level } from '../types'
import { finishes, settle } from './bot'

const seeds = Array.from({ length: 24 }, (_, index) => mix(2026, index))
const depths = [1, 2, 3, 4, 6, 8]
const levels = seeds.flatMap((seed) => depths.map((depth) => generateLevel(seed, depth)))
const withoutHunters = (cavern: Level): Level => ({ ...cavern, enemies: [], eyes: [], spiders: [] })

describe('random', () => {
  it('gives the same number for the same seed and salt', () => {
    expect(unit(7, 3)).toBe(unit(7, 3))
  })

  it('gives numbers from 0 to 1', () => {
    const values = seeds.map((seed) => unit(seed, 1))
    expect([Math.min(...values) >= 0, Math.max(...values) < 1]).toStrictEqual([true, true])
  })

  it('gives a number in a range', () => {
    const value = between(9, 2, 10, 20)
    expect([value >= 10, value < 20]).toStrictEqual([true, true])
  })

  it('mixes a seed into a new one', () => {
    expect(new Set([mix(1, 1), mix(1, 2), mix(2, 1)]).size).toBe(3)
  })
})

describe('level heights', () => {
  it('snaps a floor to a grid of 30 pixels, in a range', () => {
    expect([level(500), level(514), level(100), level(2000)]).toStrictEqual([510, 510, 390, 1170])
  })
})

describe('chunkKind', () => {
  const places = (depth: number) => Array.from({ length: chunkCount(depth) }, (_, index) => index)
  const kinds = (depth: number, at: (count: number) => readonly number[] = places) =>
    new Set(
      seeds.flatMap((seed) => at(chunkCount(depth)).map((index) => chunkKind(seed, depth, index))),
    )
  const calm = new Set(['run', 'pit', 'stones', 'moss', 'descend', 'climb'])

  it('keeps hunters, chime gauntlets, towers, wells and crumbling bridges out of the first depth', () => {
    expect(kinds(1)).toStrictEqual(
      new Set([
        ...calm,
        'eye',
        'chasm',
        'ledge',
        'shaft',
        'cache',
        'fork',
        'detour',
        'hall',
        'dark',
      ]),
    )
  })

  it('opens and ends each cavern with a calm chunk', () => {
    expect([kinds(6, () => [0]), kinds(6, (count) => [count - 1])]).toStrictEqual([calm, calm])
  })

  it('makes the chunk before the last a signature room, deeper down', () => {
    expect(kinds(6, (count) => [count - 2])).toStrictEqual(
      new Set(['hunter', 'tower', 'well', 'den', 'bridge', 'lure', 'hall', 'dark']),
    )
  })

  it('builds up between the calm start and the peak', () => {
    const middle = (count: number) => Math.floor(count / 2)
    expect(
      kinds(6, (count) =>
        places(6)
          .slice(1, count - 2)
          .filter((index) => index !== middle(count)),
      ),
    ).toStrictEqual(
      new Set([
        ...calm,
        'gauntlet',
        'eye',
        'chasm',
        'ledge',
        'shaft',
        'crumble',
        'cache',
        'fork',
        'detour',
      ]),
    )
  })

  it('puts an anchor room in the middle of each cavern from depth 2', () => {
    expect([
      kinds(6, (count) => [Math.floor(count / 2)]),
      [...kinds(1)].some((kind) => ['cathedral', 'gallery'].includes(kind)),
    ]).toStrictEqual([new Set(['cathedral', 'gallery']), false])
  })

  it('never starts a cavern with a hunter or an eye', () => {
    expect(seeds.some((seed) => ['hunter', 'eye'].includes(chunkKind(seed, 8, 0)))).toBe(false)
  })

  it('adds chunks with depth, up to a limit', () => {
    expect([chunkCount(1), chunkCount(5), chunkCount(30)]).toStrictEqual([5, 9, 12])
  })
})

describe('generateLevel', () => {
  it('makes the same cavern from the same seed and depth', () => {
    expect(generateLevel(42, 3)).toStrictEqual(generateLevel(42, 3))
  })

  it('makes a new cavern at each depth', () => {
    expect(generateLevel(42, 3)).not.toStrictEqual(generateLevel(42, 4))
  })

  it('names the depth', () => {
    expect(generateLevel(42, 3).name).toMatch(/^DEPTH 3 · THE [A-Z]+ [A-Z]+$/)
  })

  it('keeps each platform, chime and exit inside the cavern', () => {
    const outside = levels.filter(
      (cavern) =>
        cavern.platforms.some((item) => item.x < 0 || item.x + item.w > cavern.width) ||
        cavern.chimes.some((chime) => chime.y < 60 || chime.x > cavern.width) ||
        cavern.exit.x + cavern.exit.w > cavern.width,
    )
    expect(outside).toStrictEqual([])
  })

  it('rolls nesting eyes only in the deeper caverns', () => {
    const nests = (depth: number) =>
      seeds.flatMap((seed) => generateLevel(seed, depth).eyes.filter((eye) => eye.nest === true))
    expect([nests(1).length, nests(6).length > 0]).toStrictEqual([0, true])
  })

  it('rolls each eye on the floor of its chunk', () => {
    const floating = levels.flatMap((cavern) =>
      cavern.eyes.filter((eye) =>
        cavern.platforms.every(
          (item) =>
            !(
              item.y === eye.y + 12 + 5 * Number(eye.nest === true) &&
              item.x <= eye.x &&
              item.x + item.w >= eye.x
            ),
        ),
      ),
    )
    expect(floating).toStrictEqual([])
  })

  it('puts each hunter on a stone floor that holds its patrol', () => {
    const stranded = levels.flatMap((cavern) =>
      cavern.enemies.filter((hunter) =>
        cavern.platforms.every(
          (item) =>
            !(
              item.mat === 'stone' &&
              item.y === hunter.y + 40 &&
              item.x <= hunter.minX &&
              item.x + item.w >= hunter.maxX
            ),
        ),
      ),
    )
    expect(stranded).toStrictEqual([])
  })

  it('hangs each spider on the face of a stone cliff, deeper down', () => {
    const spiders = levels.flatMap((cavern) =>
      cavern.spiders.map((spider) => ({ spider, platforms: cavern.platforms })),
    )
    const loose = spiders.filter(({ spider, platforms }) =>
      platforms.every(
        (item) => !(item.x === spider.x && item.y <= spider.minY && item.y + item.h >= spider.maxY),
      ),
    )
    expect([spiders.length > 0, loose]).toStrictEqual([true, []])
  })

  it('keeps every chunk of every cavern inside the cavern contract', () => {
    expect(levels.flatMap((cavern) => cavern.faults)).toStrictEqual([])
  })

  it('reports a chunk kind that breaks the cavern contract, and builds a run', () => {
    expect(chunkKind(42, 0, 0)).toBe('run')
  })

  it('reports a built chunk that is out of reach', () => {
    const wide = chasmChunk({ x: 0, y: 900 }, { seed: 5, hard: 0, height: 1300 })
    const faults = checkPiece(wide, {
      kind: 'pit',
      depth: 3,
      index: 1,
      cursor: { x: 0, y: 900 },
      theme: 'stone',
      grown: 0,
    })
    expect(faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual(['check_chunk'])
  })

  it('reports a way to the exit that is out of reach', () => {
    const cliff = { x: 100, y: 300, w: 260, h: 1000, mat: 'stone' as const }
    const ending = {
      platforms: [cliff],
      path: [cliff],
      exit: { x: 270, y: 215, w: 44, h: 85 },
      width: 390,
    }
    const faults = checkExit(ending, { x: 100, y: 900 }, 'right')
    expect(faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual(['check_exit'])
  })

  it('reports a cavern that breaks the cavern contract', () => {
    const shallow = generateLevel(42, 0)
    expect(shallow.faults.map((fault) => fault.split(':', 1)[0])).toStrictEqual([
      'count_chunks',
      'key_of_depth',
      'theme_of_depth',
      'choose_exit',
    ])
  })

  it('starts the player on solid ground', () => {
    const game = settle(generateLevel(42, 5))
    expect([game.status, game.player.grounded]).toStrictEqual(['playing', true])
  })

  it.each(depths)(
    'can be finished at depth %i by a player who jumps at edges',
    (depth) => {
      const stuck = seeds.filter((seed) => !finishes(withoutHunters(generateLevel(seed, depth))))
      expect(stuck).toStrictEqual([])
    },
    30_000,
  )
})

describe('stairs', () => {
  it('end on a wide landing, lower for a descent and higher for a climb', () => {
    const roll = { seed: 5, hard: 0, height: 1300 }
    const down = descendChunk({ x: 0, y: 600 }, roll)
    const up = climbChunk({ x: 0, y: 900 }, roll)
    expect([down.end.y > 600, up.end.y < 900, down.platforms.at(-1)?.w]).toStrictEqual([
      true,
      true,
      200,
    ])
  })
})

describe('flap chunks', () => {
  const roll = { seed: 5, hard: 0, height: 1300 }
  const reach = moves.jumpSpeed ** 2 / (2 * moves.gravity)

  it('raise a ledge higher than one jump can reach', () => {
    const [low, high] = ledgeChunk({ x: 0, y: 900 }, roll).platforms
    expect([(low?.y ?? 0) - (high?.y ?? 0), reach < 120]).toStrictEqual([120, true])
  })

  it('raise a shaft higher than a jump and a flap can reach', () => {
    const flap = moves.flapSpeed ** 2 / (2 * moves.gravity)
    const { end } = shaftChunk({ x: 0, y: 900 }, roll)
    expect([900 - end.y, reach + flap < 270]).toStrictEqual([270, true])
  })

  it('become a descent when they start too high in the cave', () => {
    const cursor = { x: 0, y: 420 }
    expect(shaftChunk(cursor, roll)).toStrictEqual({
      ...descendChunk(cursor, roll),
      became: 'descend',
    })
  })

  it('raise a tower higher than a shaft', () => {
    expect(900 - towerChunk({ x: 0, y: 900 }, roll).end.y).toBe(390)
  })

  it('put spikes under a well, and hang its pillar high enough to jump under', () => {
    const [ledge, pit, pillar] = wellChunk({ x: 0, y: 900 }, roll).platforms
    const head = 900 - reach - 30
    expect([ledge?.mat, pit?.mat, (pillar?.y ?? 0) + (pillar?.h ?? 0) < head]).toStrictEqual([
      'stone',
      'hazard',
      true,
    ])
  })

  it('open a chasm wider than one jump can cross', () => {
    const [pit] = chasmChunk({ x: 0, y: 900 }, roll).platforms
    const across = ((2 * moves.jumpSpeed) / moves.gravity) * moves.runSpeed
    expect([(pit?.w ?? 0) > across, pit?.mat]).toStrictEqual([true, 'hazard'])
  })
})

describe('keyFor', () => {
  it('drops the key a semitone at each depth', () => {
    expect([1, 2, 12, 13].map((depth) => keyFor(7, depth).root)).toStrictEqual([11, 10, 0, 11])
  })

  it('picks a minor, dorian or phrygian mode from the seed', () => {
    expect(new Set(seeds.map((seed) => keyFor(seed, 1).mode))).toStrictEqual(
      new Set(['minor', 'dorian', 'phrygian']),
    )
  })
})
