import { runOperation, type Effect } from '@/core/contracts/echoes/echoes.generated'
import { echoes } from '@/core/echoes'
import { noise } from '@/core/geometry'
import type { Game, GameEvent, Platform, Stone, Stroke } from '@/core/types'

interface Drop {
  x: number
  y: number
  vy: number
  floor: number
  landed: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  born: number
}

export interface Bolt {
  x: number
  y: number
  born: number
}

export interface SeedFx {
  kind: 'crackle' | 'grab' | 'burst'
  x: number
  y: number
  born: number
}

interface Arc {
  x: number
  y: number
  side: number
  born: number
}

interface Stain {
  x1: number
  y1: number
  x2: number
  y2: number
  count: number
  last: number
}

export interface Effects {
  drops: Drop[]
  sparks: Spark[]
  arcs: Arc[]
  bolts: Bolt[]
  seeds: SeedFx[]
  stains: Map<string, Stain>
  seen: WeakSet<Stroke>
  reveal: number
  glow: { born: number; strength: number }
  shake: number
  nextDrop: number
  count: number
  lastTime: number
}

export const createEffects = (): Effects => ({
  drops: [],
  sparks: [],
  arcs: [],
  bolts: [],
  seeds: [],
  stains: new Map(),
  seen: new WeakSet(),
  reveal: -99,
  glow: { born: -99, strength: 0 },
  shake: 0,
  nextDrop: 1,
  count: 0,
  lastTime: 0,
})

const stainLimit = 600

const random = (fx: Effects): number => {
  fx.count += 1
  return noise(fx.count * 7.31)
}

const solidsAt = (platforms: readonly Platform[], x: number): readonly Platform[] =>
  platforms.filter((item) => item.mat !== 'hazard' && item.x <= x && item.x + item.w >= x)

const spawnDrop = (fx: Effects, game: Game) => {
  const x = game.player.x + (random(fx) - 0.5) * 640
  const column = solidsAt(game.level.platforms, x)
  const ceilings = column.filter((item) => item.y + item.h <= game.player.y)
  if (ceilings.length === 0) return
  const ceiling = Math.max(...ceilings.map((item) => item.y + item.h))
  const floors = column.filter((item) => item.y > ceiling + 20)
  if (floors.length === 0) return
  const floor = Math.min(...floors.map((item) => item.y))
  fx.drops.push({ x, y: ceiling, vy: 0, floor, landed: -1 })
}

const burst = (fx: Effects, game: Game, at: { x: number; y: number }, count: number) => {
  for (let index = 0; index < count; index += 1) {
    const angle = Math.PI * (0.15 + random(fx) * 0.7)
    const speed = 50 + random(fx) * (count > 9 ? 220 : 110)
    fx.sparks.push({
      x: at.x + (random(fx) - 0.5) * 16,
      y: at.y,
      vx: Math.cos(angle) * speed * (random(fx) < 0.5 ? -1 : 1),
      vy: Math.sin(angle) * speed * (count > 9 ? -1 : 1),
      born: game.time,
    })
  }
}

const loud = (event: GameEvent): number => {
  if (event.kind === 'death') return 6
  if (event.kind === 'collapse' || event.kind === 'slain' || event.kind === 'storm') return 4
  if (event.kind === 'opened' || event.kind === 'found') return 1.2
  if (event.kind === 'struck') return 0.6
  if (event.kind === 'sound' && event.radius >= 400) return 3
  return 0
}

const reported = (operation: string, failures: readonly { failure_message: string }[]) => {
  console.error(`${operation}: ${failures.map((failure) => failure.failure_message).join(', ')}`)
}

const lifeOf = (effect: Effect): number => {
  const result = runOperation(echoes, 'time_effect', { effect })
  if (result.ok) return result.value.lasts
  reported('time_effect', result.failures)
  return 1
}

export const effectTimes = {
  sparkLife: lifeOf('spark'),
  arcLife: lifeOf('arc'),
  ringLife: lifeOf('ring'),
  stainLife: lifeOf('stain'),
  rubbleLife: lifeOf('rubble'),
  remainsLife: lifeOf('remains'),
  shardLife: lifeOf('shards'),
  crackTime: lifeOf('crack'),
  flashTime: lifeOf('flash'),
  landingTime: lifeOf('landing'),
  flipTime: lifeOf('flip'),
  boltLife: lifeOf('bolt'),
  crackleLife: lifeOf('crackle'),
  grabLife: lifeOf('grab'),
  burstLife: lifeOf('burst'),
}
const { sparkLife, arcLife, ringLife, boltLife } = effectTimes

const seedLives: Record<SeedFx['kind'], number> = {
  crackle: effectTimes.crackleLife,
  grab: effectTimes.grabLife,
  burst: effectTimes.burstLife,
}

export const stoneSight = (
  stone: Stone,
  status: Game['status'],
): 'taken' | 'missed' | 'glimpsed' | 'unseen' => {
  const result = runOperation(echoes, 'show_stone', {
    found: stone.found,
    revealed: stone.revealed,
    status,
  })
  if (result.ok) return result.output
  reported('show_stone', result.failures)
  return 'unseen'
}

export const caveLight = (fx: Effects, time: number): number => {
  const result = runOperation(echoes, 'glow_ridges', {
    age: time - fx.glow.born,
    strength: fx.glow.strength,
  })
  if (result.ok) return result.value.light
  reported('glow_ridges', result.failures)
  return 0
}

const lightRidges = (fx: Effects, game: Game, event: Extract<GameEvent, { kind: 'sound' }>) => {
  const result = runOperation(echoes, 'light_ridges', {
    verb: event.verb,
    radius: event.radius,
    current: caveLight(fx, game.time),
  })
  if (!result.ok) {
    reported('light_ridges', result.failures)
    return
  }
  if (result.output === 'lit') fx.glow = { born: game.time, strength: result.value.strength }
}

const wipeStains = (fx: Effects, wall: { x: number; y: number; w: number; h: number }) => {
  for (const [key, stain] of fx.stains) {
    const x = (stain.x1 + stain.x2) / 2
    const y = (stain.y1 + stain.y2) / 2
    const inside =
      x >= wall.x - 2 && x <= wall.x + wall.w + 2 && y >= wall.y - 2 && y <= wall.y + wall.h + 2
    if (inside) fx.stains.delete(key)
  }
}

const remember = (fx: Effects, game: Game, event: GameEvent) => {
  const { player } = game
  if (event.kind === 'flap') {
    burst(fx, game, { x: player.x + player.w / 2, y: player.y + player.h / 2 }, 9)
  }
  if (event.kind === 'found') burst(fx, game, event, 28)
  if (event.kind === 'crackle' || event.kind === 'grab') {
    fx.seeds.push({ kind: event.kind, x: event.x, y: event.y, born: game.time })
  }
  if (event.kind === 'storm') {
    fx.seeds.push({ kind: 'burst', x: event.x, y: event.y, born: game.time })
    fx.bolts.push({ x: event.x, y: event.y, born: game.time })
  }
  if (event.kind === 'kick') {
    const side = player.vx > 0 ? -1 : 1
    const x = side === 1 ? player.x + player.w : player.x
    fx.arcs.push({ x, y: player.y + player.h / 2, side, born: game.time })
  }
  if (event.kind === 'escape') fx.reveal = game.time
  if (event.kind === 'opened') wipeStains(fx, event)
  if (event.kind === 'sound') lightRidges(fx, game, event)
  fx.shake = Math.max(fx.shake, loud(event))
}

const stainStrokes = (fx: Effects, strokes: readonly Stroke[]) => {
  for (const stroke of strokes) {
    if (fx.seen.has(stroke)) continue
    fx.seen.add(stroke)
    const key = `${Math.round((stroke.x1 + stroke.x2) / 40)}:${Math.round((stroke.y1 + stroke.y2) / 40)}`
    const old = fx.stains.get(key)
    fx.stains.set(key, { ...stroke, count: (old?.count ?? 0) + 1, last: stroke.born })
  }
  if (fx.stains.size <= stainLimit) return
  const oldest = [...fx.stains].sort((a, b) => a[1].last - b[1].last)
  for (const [key] of oldest.slice(0, fx.stains.size - stainLimit)) fx.stains.delete(key)
}

const fall = (fx: Effects, game: Game, dt: number) => {
  for (const drop of fx.drops) {
    if (drop.landed >= 0) continue
    drop.vy += 1800 * dt
    drop.y += drop.vy * dt
    if (drop.y >= drop.floor) {
      drop.y = drop.floor
      drop.landed = game.time
    }
  }
  fx.drops = fx.drops.filter((drop) => drop.landed < 0 || game.time - drop.landed < ringLife)
}

const drift = (fx: Effects, game: Game, dt: number) => {
  for (const spark of fx.sparks) {
    spark.vy += 160 * dt
    spark.vx *= 1 - 2 * dt
    spark.x += spark.vx * dt
    spark.y += spark.vy * dt
  }
  fx.sparks = fx.sparks.filter((spark) => game.time - spark.born < sparkLife)
  fx.arcs = fx.arcs.filter((arc) => game.time - arc.born < arcLife)
  fx.bolts = fx.bolts.filter((bolt) => game.time - bolt.born < boltLife)
  fx.seeds = fx.seeds.filter((seed) => game.time - seed.born < seedLives[seed.kind])
}

export const stepEffects = (fx: Effects, game: Game, dt: number) => {
  if (game.time < fx.lastTime) Object.assign(fx, createEffects())
  for (const event of game.events) remember(fx, game, event)
  stainStrokes(fx, game.strokes)
  if (game.time > fx.nextDrop) {
    spawnDrop(fx, game)
    fx.nextDrop = game.time + 0.8 + random(fx) * 1.6
  }
  fall(fx, game, dt)
  drift(fx, game, dt)
  fx.shake *= Math.exp(-7 * dt)
  fx.lastTime = game.time
}
