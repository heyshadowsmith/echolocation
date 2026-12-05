import { inkOf } from '@/core/ink'
import { pebblePath } from '@/core/throwing'
import { exitShare, shownShare } from '@/core/display'
import type { Game, Hunter, Player } from '@/core/types'
import type { Anim } from './animator'
import type { Camera } from './camera'
import { drawInk, drawWaves } from './ink-layer'
import { createPaper } from './paper'
import { depthTint, drawDust, drawFog } from './atmosphere'
import { caveLight, type Effects } from './effects'
import { drawReveal, drawStains, drawTrails } from './effects-draw'
import { drawEye } from './sprites/eye'
import { drawHunter } from './sprites/hunter'
import { aimedSeed, drawPlayer } from './sprites/player'
import { colorOf, partnersShown } from '@/core/together'
import { drawRemains, drawRubble } from './sprites/remains'
import { drawWalls } from './sprites/walls'
import { drawSpider } from './sprites/spider'
import { drawBolts } from './sprites/bolts'
import { drawHeldSeed, drawStorms, drawThrownSeed } from './sprites/seed'
import { drawBursts } from './sprites/seed-burst'
import { drawStones } from './sprites/stone'

type Context = CanvasRenderingContext2D

const compassPeriod = 2.4
const paper = createPaper()

const circle = (x: number, y: number, radius: number): Path2D => {
  const path = new Path2D()
  path.arc(x, y, radius, 0, Math.PI * 2)
  return path
}

const drawExit = (context: Context, game: Game) => {
  const { exit } = game.level
  const phase = (game.time % compassPeriod) / compassPeriod
  context.strokeStyle = inkOf('exit').color
  context.lineWidth = 1.5
  context.globalAlpha = 0.35 * (1 - phase)
  context.stroke(circle(exit.x + exit.w / 2, exit.y + exit.h / 2, 20 + phase * 140))
  context.globalAlpha = 0.15 + 0.85 * exitShare(game.exitLit)
  context.lineWidth = 3
  context.strokeRect(exit.x, exit.y, exit.w, exit.h)
}

const drawChimes = (context: Context, game: Game) => {
  for (const chime of game.chimes) {
    const ringing = chime.remaining > 0
    const seen = Math.max(shownShare(chime.revealed), ringing ? 1 : 0)
    if (seen <= 0) continue
    const shake = ringing ? Math.sin(game.time * 20) * 2 : 0
    const path = circle(chime.x, chime.y, chime.radius + shake)
    path.moveTo(chime.x, chime.y - chime.radius)
    path.lineTo(chime.x, chime.y - chime.radius - 40)
    context.globalAlpha = seen
    context.strokeStyle = inkOf('chime').color
    context.lineWidth = ringing ? 3 : 2
    context.stroke(path)
  }
}

const drawHunterOf = (context: Context, hunter: Hunter, time: number) => {
  const alert = hunter.mode !== 'patrol'
  const seen = alert ? 1 : shownShare(hunter.revealed)
  if (seen <= 0) return
  context.globalAlpha = seen
  context.strokeStyle = inkOf(alert ? 'hazard' : 'stone').color
  drawHunter(context, hunter, time)
}

const drawAim = (context: Context, game: Game) => {
  if (!game.player.aiming) return
  const path = pebblePath(game.player, game.level.platforms, game.chimes)
  context.fillStyle = inkOf('stone').color
  for (const [index, point] of path.entries()) {
    const dot = new Path2D()
    dot.arc(point.x, point.y, 1.6, 0, Math.PI * 2)
    context.globalAlpha = 0.7 * (1 - index / (path.length + 4))
    context.fill(dot)
  }
  const last = path.at(-1)
  if (last === undefined) return
  const target = new Path2D()
  target.arc(last.x, last.y, 6 + Math.sin(game.time * 8), 0, Math.PI * 2)
  context.strokeStyle = inkOf('stone').color
  context.globalAlpha = 0.5
  context.lineWidth = 1.2
  context.stroke(target)
}

const drawPebbles = (context: Context, game: Game) => {
  context.globalAlpha = 0.7
  context.fillStyle = inkOf('stone').color
  for (const pebble of game.pebbles) {
    if (pebble.seed) drawThrownSeed(context, pebble)
    else {
      context.fillStyle = inkOf('stone').color
      context.fillRect(pebble.x - 2, pebble.y - 2, 4, 4)
    }
  }
}

const colors = new Map<number, string>()

const seatColor = (seat: number): string => {
  const known = colors.get(seat)
  if (known !== undefined) return known
  const painted = colorOf(seat)
  for (const fault of painted.faults) console.error(fault)
  colors.set(seat, painted.value)
  return painted.value
}

const drawName = (
  context: Context,
  body: Player,
  look: { name: string; color: string; strength: number },
) => {
  context.save()
  context.globalAlpha = 0.85 * look.strength
  context.fillStyle = look.color
  context.font = '600 7px system-ui, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'bottom'
  context.fillText(look.name, body.x + body.w / 2, body.y - 13)
  context.restore()
}

const drawPartners = (
  context: Context,
  game: Game,
  frame: Pick<Frame, 'partnerAnims' | 'names'>,
) => {
  for (const partner of partnersShown(game)) {
    const anim = frame.partnerAnims.get(partner.seat)
    if (partner.shown <= 0 || anim === undefined) continue
    const color = seatColor(partner.seat)
    const view = { ...game, player: partner.body, status: 'playing' as const }
    drawPlayer(context, view, anim, { color, strength: partner.shown })
    const name = frame.names.get(partner.seat) ?? ''
    if (name !== '') drawName(context, partner.body, { name, color, strength: partner.shown })
  }
}

export interface Frame {
  camera: Camera
  anim: Anim
  partnerAnims: ReadonlyMap<number, Anim>
  lite: boolean
  fx: Effects
  depth: number
  thickness: number
  sparse: boolean
  names: ReadonlyMap<number, string>
}

const drawSelf = (context: Context, game: Game, frame: Frame) => {
  const aimed = aimedSeed(game, frame.anim)
  const seed = () => {
    drawHeldSeed(context, game, { fx: frame.fx.seeds, aimed })
  }
  if (aimed !== undefined) seed()
  if (game.status !== 'home') {
    const seat = game.party?.seat
    const color = seat === undefined ? inkOf('stone').color : seatColor(seat)
    drawPlayer(context, game, frame.anim, { color, strength: 1 })
  }
  if (aimed === undefined) seed()
}

export const render = (context: Context, game: Game, frame: Frame) => {
  const { camera } = frame
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = 1
  context.fillStyle = depthTint(frame.depth, game.level.theme)
  context.fillRect(0, 0, camera.width, camera.height)
  drawFog(context, camera, caveLight(frame.fx, game.time))
  context.setTransform(
    camera.scale,
    0,
    0,
    camera.scale,
    -camera.x * camera.scale,
    -camera.y * camera.scale,
  )
  context.lineCap = 'round'
  if (!frame.sparse) drawDust(context, frame, game.waves, game.time)
  drawStains(context, frame.fx, game.time)
  drawWaves(context, game.waves, game.time, {
    platforms: game.level.platforms,
    rays: frame.lite ? 28 : 56,
  })
  const focus = { x: game.player.x + game.player.w / 2, y: game.player.y + game.player.h / 2 }
  drawInk(context, game.strokes, game.time, {
    camera,
    lite: frame.lite || frame.sparse,
    focus,
    thickness: frame.thickness,
  })
  drawReveal(context, frame.fx, game)
  drawExit(context, game)
  drawChimes(context, game)
  drawStones(context, game)
  drawStorms(context, game, frame.fx.seeds)
  for (const hunter of game.hunters) drawHunterOf(context, hunter, game.time)
  for (const eye of game.eyes) drawEye(context, eye)
  for (const spider of game.spiders) drawSpider(context, spider)
  drawRemains(context, frame.anim.remains, game.time)
  drawRubble(context, { rubble: frame.anim.rubble, ledges: game.ledges, time: game.time })
  drawWalls(context, {
    walls: game.walls,
    struck: frame.anim.struck,
    shards: frame.anim.shards,
    time: game.time,
  })
  drawTrails(context, frame.fx, game)
  drawBolts(context, frame.fx.bolts, game.time)
  drawBursts(context, frame.fx.seeds, game.time)
  drawPebbles(context, game)
  drawAim(context, game)
  drawPartners(context, game, frame)
  drawSelf(context, game, frame)
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.globalAlpha = 1
  paper.draw(context, camera.width, camera.height)
}
