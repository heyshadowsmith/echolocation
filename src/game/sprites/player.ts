import { chargeShare } from '@/core/display'
import type { Game, Player, Point } from '@/core/types'
import type { Anim } from '../animator'
import { seedHand, arms, jointsOf, legs } from './player-limbs'
import { poseOf, type Pose } from './player-pose'
import { headgear } from './wanderer-parts'

type Context = CanvasRenderingContext2D

const figure = (pose: Pose, player: Player): Path2D => {
  const joints = jointsOf(pose)
  const path = new Path2D()
  const radius = 4.2
  path.moveTo(joints.head.x + radius, joints.head.y)
  path.arc(joints.head.x, joints.head.y, radius, 0, Math.PI * 2)
  path.moveTo(joints.neck.x, joints.neck.y)
  path.lineTo(joints.hip.x, joints.hip.y)
  headgear(path, pose, joints)
  legs(path, pose, joints)
  arms(path, pose, joints, player)
  return path
}

const voice = (context: Context, player: Player) => {
  const charge = chargeShare(player.charge)
  for (const ring of [1, 2, 3]) {
    const path = new Path2D()
    path.arc(5, -25, 2 + ring * (2 + charge * 4), -0.7, 0.7)
    context.globalAlpha = (0.25 + charge * 0.6) / ring
    context.stroke(path)
  }
}

const dust = (context: Context, game: Game, anim: Anim) => {
  const landing = game.time - anim.landed.at
  const skid = game.time - anim.skid.at
  const age = Math.min(
    landing < 0.35 && anim.landed.value > 0.4 ? landing : 9,
    skid < 0.25 ? skid : 9,
  )
  if (age > 0.35) return
  const { player } = game
  const feet = { x: player.x + player.w / 2, y: player.y + player.h }
  const path = new Path2D()
  for (const index of [1, 2, 3]) {
    for (const side of [1, -1]) {
      const x = feet.x + side * (4 + age * 70 * (index / 3))
      const y = feet.y - age * 22 * Math.sin(index) - 1
      path.moveTo(x, y)
      path.lineTo(x + side * 1.5, y - 0.5)
    }
  }
  context.globalAlpha = 0.8 * (1 - age / 0.35)
  context.stroke(path)
}

const grit = (context: Context, game: Game) => {
  const { player } = game
  if (player.cling === 0) return
  const x = player.cling === 1 ? player.x + player.w : player.x
  const path = new Path2D()
  for (const index of [0, 1, 2, 3]) {
    const age = (game.time * 1.7 + index / 4) % 1
    const y = player.y + 6 + age * 26
    path.moveTo(x - player.cling * (1 + index), y)
    path.lineTo(x - player.cling * (1 + index), y + 1.5)
  }
  context.globalAlpha = 0.55
  context.stroke(path)
}

const drips = (context: Context, seconds: number) => {
  const path = new Path2D()
  for (const [index, x] of [-4, -1, 2, 5].entries()) {
    const length = seconds * (30 + index * 12)
    path.moveTo(x, -8 - index * 2)
    path.lineTo(x, -8 - index * 2 + length)
  }
  context.globalAlpha = Math.max(0, 0.8 - seconds * 0.6)
  context.stroke(path)
}

const scaleOf = (pose: Pose, player: Player): Point => ({
  x: (player.cling === 0 ? player.facing : player.cling) * (1 + pose.squash - pose.stretch * 0.5),
  y: 1 - pose.squash + pose.stretch,
})

export const aimedSeed = (game: Game, anim: Anim): Point | undefined => {
  const { player } = game
  const pose = poseOf(game, anim)
  if (pose.arms !== 'windup') return undefined
  const local = seedHand(pose, player)
  const lifted = { x: local.x, y: local.y + 15 }
  const turned = {
    x: lifted.x * Math.cos(pose.spin) - lifted.y * Math.sin(pose.spin),
    y: lifted.x * Math.sin(pose.spin) + lifted.y * Math.cos(pose.spin) - 15,
  }
  const scale = scaleOf(pose, player)
  return {
    x: player.x + player.w / 2 + turned.x * scale.x,
    y: player.y + player.h + turned.y * scale.y,
  }
}

export const drawPlayer = (
  context: Context,
  game: Game,
  anim: Anim,
  look: { color: string; strength: number },
) => {
  const { color, strength } = look
  const { player } = game
  const pose = poseOf(game, anim)
  const dead = game.status === 'dead'
  const alpha = (dead ? Math.max(0.1, 0.9 - game.statusTime) : 0.95) * strength
  context.save()
  context.strokeStyle = color
  context.lineWidth = 1.7
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.globalAlpha = alpha
  dust(context, game, anim)
  grit(context, game)
  context.globalAlpha = alpha
  context.translate(player.x + player.w / 2, player.y + player.h)
  const scale = scaleOf(pose, player)
  context.scale(scale.x, scale.y)
  context.translate(0, -15)
  context.rotate(pose.spin)
  context.translate(0, 15)
  context.stroke(figure(pose, player))
  if (player.charging) voice(context, player)
  if (dead) drips(context, game.statusTime)
  context.restore()
}
