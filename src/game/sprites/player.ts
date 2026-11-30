import { tuning } from '@/core/tuning'
import type { Game, Player } from '@/core/types'

type Context = CanvasRenderingContext2D

interface Pose {
  speed: number
  stride: number
  bob: number
  time: number
  grounded: boolean
}

const poseOf = (player: Player, time: number): Pose => {
  const speed = Math.min(1, Math.abs(player.vx) / tuning.runSpeed)
  const stride = player.grounded ? Math.sin(player.x / 9) * speed : 0
  return { speed, stride, bob: Math.abs(stride) * 1.2, time, grounded: player.grounded }
}

const legs = (path: Path2D, pose: Pose) => {
  for (const side of [1, -1]) {
    const swing = pose.stride * side
    const lift = pose.grounded ? Math.max(0, -swing) * 2.5 : 3
    const knee = pose.grounded ? { x: swing * 5 + 1.5, y: -6 - lift } : { x: 3 + side, y: -8 }
    const foot = pose.grounded ? { x: swing * 7, y: -lift } : { x: side * 2 - 1, y: -3 }
    path.moveTo(0, -12 - pose.bob * 0.3)
    path.lineTo(knee.x, knee.y)
    path.lineTo(foot.x, foot.y)
  }
}

const aimingArm = (path: Path2D, player: Player) => {
  const length = Math.hypot(player.aim.x, player.aim.y) || 1
  const dx = (player.aim.x * player.facing) / length
  const dy = player.aim.y / length
  path.moveTo(0.5, -19)
  path.lineTo(0.5 + dx * 4.5 - dy, -19 + dy * 4.5 + dx)
  path.lineTo(0.5 + dx * 9, -19 + dy * 9)
  path.moveTo(0.5, -19)
  path.lineTo(-1.5, -15)
  path.lineTo(-1, -11.5)
}

const arms = (path: Path2D, pose: Pose, player: Player) => {
  if (player.aiming) {
    aimingArm(path, player)
    return
  }
  const { charging } = player
  for (const side of [1, -1]) {
    path.moveTo(0.5, -19 - pose.bob * 0.5)
    if (charging) {
      path.lineTo(3.5, -19 + side)
      path.lineTo(5 + side * 0.5, -24)
    } else {
      const swing = -pose.stride * side
      path.lineTo(swing * 3, -15)
      path.lineTo(swing * 5 + 1, -11.5)
    }
  }
}

const hoodAndScarf = (path: Path2D, pose: Pose) => {
  const lift = -pose.bob * 0.5
  const flutter = Math.sin(pose.time * 9)
  path.moveTo(-2.6, -28.5 + lift)
  path.quadraticCurveTo(-6, -29 + lift, -8 - pose.speed * 4, -23.5 + lift + flutter * 0.6)
  path.lineTo(-3, -22.5 + lift)
  path.moveTo(-0.5, -21.5 + lift)
  path.quadraticCurveTo(
    -4 - pose.speed * 2,
    -21 + flutter,
    -6 - pose.speed * 5,
    -17 + flutter * 1.5,
  )
  path.lineTo(-8 - pose.speed * 6, -15.5 + flutter * 2)
}

const cloak = (path: Path2D, pose: Pose) => {
  const lift = -pose.bob * 0.5
  const flutter = Math.sin(pose.time * 7) * (0.5 + pose.speed)
  path.moveTo(-1.5, -21.5 + lift)
  path.quadraticCurveTo(-4, -16, -6 - pose.speed * 4, -10 + flutter)
  path.lineTo(-2, -11 + flutter * 0.4)
  path.lineTo(3.5, -11.5)
  path.quadraticCurveTo(3.5, -17, 2.5, -21.5 + lift)
}

const figure = (pose: Pose, player: Player): Path2D => {
  const path = new Path2D()
  const lift = -pose.bob * 0.5
  path.moveTo(5.8, -25.5 + lift)
  path.arc(1.6, -25.5 + lift, 4.2, 0, Math.PI * 2)
  cloak(path, pose)
  legs(path, pose)
  arms(path, pose, player)
  hoodAndScarf(path, pose)
  return path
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

const drips = (context: Context, seconds: number) => {
  const path = new Path2D()
  for (const [index, x] of [-4, -1, 2, 5].entries()) {
    const length = seconds * (30 + index * 12)
    path.moveTo(x, -10 - index * 3)
    path.lineTo(x, -10 - index * 3 + length)
  }
  context.globalAlpha = Math.max(0, 0.8 - seconds * 0.6)
  context.stroke(path)
}

export const drawPlayer = (context: Context, game: Game, landedAt: number, color: string) => {
  const { player } = game
  const pose = poseOf(player, game.time)
  const since = game.time - landedAt
  const squash = since >= 0 && since < 0.35 ? Math.exp(-since * 14) * 0.28 : 0
  const stretch = player.vy < 0 ? Math.min(0.14, -player.vy / 4800) : 0
  context.save()
  context.translate(player.x + player.w / 2, player.y + player.h)
  context.scale(player.facing * (1 + squash - stretch * 0.5), 1 - squash + stretch)
  context.strokeStyle = color
  context.lineWidth = 1.7
  context.lineJoin = 'round'
  const dead = game.status === 'dead'
  context.globalAlpha = dead ? Math.max(0.1, 0.9 - game.statusTime) : 0.95
  context.stroke(figure(pose, player))
  if (player.charging) voice(context, player)
  if (dead) drips(context, game.statusTime)
  context.restore()
}
