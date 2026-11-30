import { tuning } from '@/core/tuning'
import type { Game, Player, Point } from '@/core/types'
import { shoulderOf, type Anim } from '../animator'
import { arms, jointsOf, legs, type Joints } from './player-limbs'
import { poseOf, type Pose } from './player-pose'

type Context = CanvasRenderingContext2D

const hood = (path: Path2D, pose: Pose, joints: Joints) => {
  const { head } = joints
  const back = -pose.look
  path.moveTo(head.x + back * 4.2, head.y - 2.8)
  path.quadraticCurveTo(
    head.x + back * 7,
    head.y - 3,
    head.x + back * (9.5 + pose.speed * 3),
    head.y + 2,
  )
  path.lineTo(head.x + back * 4.2, head.y + 3)
}

const figure = (pose: Pose, player: Player): Path2D => {
  const joints = jointsOf(pose)
  const path = new Path2D()
  path.moveTo(joints.head.x + 4.2, joints.head.y)
  path.arc(joints.head.x, joints.head.y, 4.2, 0, Math.PI * 2)
  path.moveTo(joints.neck.x, joints.neck.y)
  path.lineTo(joints.hip.x, joints.hip.y)
  hood(path, pose, joints)
  legs(path, pose, joints)
  arms(path, pose, joints, player)
  return path
}

const polyline = (points: readonly Point[], close?: Point): Path2D => {
  const path = new Path2D()
  for (const [index, point] of points.entries()) {
    if (index === 0) path.moveTo(point.x, point.y)
    else path.lineTo(point.x, point.y)
  }
  if (close !== undefined) path.lineTo(close.x, close.y)
  return path
}

const drawCloth = (context: Context, player: Player, anim: Anim) => {
  const hip = { x: player.x + player.w / 2 + player.facing * 3, y: player.y + player.h - 11.5 }
  context.stroke(polyline([shoulderOf(player), ...anim.cloak.points.slice(1)], hip))
  context.stroke(polyline(anim.scarf.points))
}

const voice = (context: Context, player: Player) => {
  const charge = Math.min(1, player.charge / (tuning.tapTime + tuning.fullCharge))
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

export const drawPlayer = (context: Context, game: Game, anim: Anim, color: string) => {
  const { player } = game
  const pose = poseOf(game, anim)
  const dead = game.status === 'dead'
  const alpha = dead ? Math.max(0.1, 0.9 - game.statusTime) : 0.95
  context.save()
  context.strokeStyle = color
  context.lineWidth = 1.7
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.globalAlpha = alpha
  drawCloth(context, player, anim)
  dust(context, game, anim)
  context.globalAlpha = alpha
  context.translate(player.x + player.w / 2, player.y + player.h)
  context.scale(
    player.facing * (1 + pose.squash - pose.stretch * 0.5),
    1 - pose.squash + pose.stretch,
  )
  context.translate(0, -15)
  context.rotate(pose.spin)
  context.translate(0, 15)
  context.stroke(figure(pose, player))
  if (player.charging) voice(context, player)
  if (dead) drips(context, game.statusTime)
  context.restore()
}
