import { handOf } from '@/core/pebbles'
import type { Player, Point } from '@/core/types'
import { heldReach } from './seed-shape'
import type { Pose } from './player-pose'

export interface Joints {
  hip: Point
  neck: Point
  head: Point
}

export const jointsOf = (pose: Pose): Joints => {
  const hipY = -12 + pose.crouch * 4 - pose.bob * 0.3
  const neck = { x: pose.lean * 10, y: -21 + pose.crouch * 6 - pose.bob * 0.5 }
  return {
    hip: { x: 0, y: hipY },
    neck,
    head: { x: neck.x + 1.1 + pose.tilt * 2, y: neck.y - 4.5 + pose.tilt * 0.6 },
  }
}

const clingLegs = (path: Path2D, pose: Pose, joints: Joints) => {
  const sway = Math.sin(pose.time * 6) * 0.8
  path.moveTo(joints.hip.x, joints.hip.y)
  path.lineTo(6, joints.hip.y + 1)
  path.lineTo(8.5, joints.hip.y + 7 + sway)
  path.moveTo(joints.hip.x, joints.hip.y)
  path.lineTo(2.5, joints.hip.y + 6)
  path.lineTo(1 - sway, joints.hip.y + 12)
}

export const legs = (path: Path2D, pose: Pose, joints: Joints) => {
  if (pose.cling) {
    clingLegs(path, pose, joints)
    return
  }
  for (const side of [1, -1]) {
    const swing = pose.stride * side
    const stance = (1 - pose.speed) * side * 2.2
    const lift = pose.grounded ? Math.max(0, -swing) * 2.5 : 3
    const knee = pose.grounded
      ? { x: swing * 5 + 1.5 + stance * 0.6, y: joints.hip.y + 6 - lift + pose.crouch * 1.5 }
      : { x: 3 + side + pose.tuck * 3, y: joints.hip.y + 4 - pose.tuck * 6 }
    const foot = pose.grounded
      ? { x: swing * 7 + stance + side * pose.crouch * 2, y: -lift }
      : { x: side * 2 - 1 + pose.tuck * 2, y: joints.hip.y + 9 - pose.tuck * 6 }
    path.moveTo(joints.hip.x, joints.hip.y)
    path.lineTo(knee.x, knee.y)
    path.lineTo(foot.x, foot.y)
  }
}

const limb = (path: Path2D, from: Point, elbow: Point, hand: Point) => {
  path.moveTo(from.x, from.y)
  path.lineTo(elbow.x, elbow.y)
  path.lineTo(hand.x, hand.y)
}

const reach = (shoulder: Point, angle: number, length: number) => ({
  elbow: {
    x: shoulder.x + Math.cos(angle) * length * 0.5,
    y: shoulder.y + Math.sin(angle) * length * 0.5,
  },
  hand: { x: shoulder.x + Math.cos(angle) * length, y: shoulder.y + Math.sin(angle) * length },
})

const aimAngle = (player: Player): number => Math.atan2(player.aim.y, player.aim.x * player.facing)

const aimLength = 9
const seedGap = 4

const windupOf = (player: Player): Point => {
  const back = { x: -player.aim.x * player.facing - 0.4, y: -player.aim.y - 1.2 }
  const size = Math.hypot(back.x, back.y) || 1
  return { x: back.x / size, y: back.y / size }
}

export const seedHand = (pose: Pose, player: Player): Point => {
  const { neck } = jointsOf(pose)
  const back = windupOf(player)
  const length = aimLength + seedGap
  return { x: neck.x + back.x * length, y: neck.y + 2 + back.y * length }
}

const windup = (path: Path2D, shoulder: Point, player: Player) => {
  const back = windupOf(player)
  const hand = { x: shoulder.x + back.x * aimLength, y: shoulder.y + back.y * aimLength }
  const elbow = { x: shoulder.x + back.x * 4.5 + back.y * 1.5, y: shoulder.y + back.y * 4.5 - 1.5 }
  limb(path, shoulder, elbow, hand)
  const lead = reach(shoulder, aimAngle(player), 7.5)
  limb(path, shoulder, { x: lead.elbow.x + 0.8, y: lead.elbow.y }, lead.hand)
}

const angles = (pose: Pose, player: Player): readonly [number, number] => {
  const t = pose.time
  switch (pose.arms) {
    case 'swing': {
      return [Math.PI / 2 - 0.3 - pose.stride * 1.1, Math.PI / 2 + 0.35 + pose.stride * 1.1]
    }
    case 'yell': {
      return [-0.5, Math.PI + 0.5]
    }
    case 'throw': {
      return [0.6, Math.PI / 2 + 0.6]
    }
    case 'aim': {
      return [aimAngle(player), Math.PI / 2 + 0.3]
    }
    case 'flail': {
      return [t * 14, t * 14 + Math.PI]
    }
    case 'balance': {
      return [-0.2 + Math.sin(t * 9) * 0.7, Math.PI + 0.2 + Math.sin(t * 9 + 1) * 0.7]
    }
    case 'stretch': {
      return [-Math.PI / 2 + 0.25, -Math.PI / 2 - 0.25]
    }
    default: {
      return [Math.PI / 2, Math.PI / 2]
    }
  }
}

const atHead = (path: Path2D, shoulder: Point, joints: Joints, pose: Pose) => {
  const { head } = joints
  if (pose.arms === 'charge') {
    for (const side of [1, -1])
      limb(path, shoulder, { x: 3.5, y: shoulder.y + side }, { x: head.x + 3.5, y: head.y + 1 })
    return
  }
  if (pose.arms === 'ears') {
    for (const side of [1, -1])
      limb(
        path,
        shoulder,
        { x: shoulder.x + side * 3, y: shoulder.y - 2 },
        { x: head.x + side * 4.6, y: head.y },
      )
    return
  }
  limb(path, shoulder, { x: shoulder.x + 4, y: shoulder.y - 3 }, { x: head.x + 5, y: head.y - 1 })
  limb(path, shoulder, { x: shoulder.x + 3, y: shoulder.y }, { x: head.x + 3.5, y: head.y + 3 })
}

const grip = (path: Path2D, shoulder: Point, pose: Pose) => {
  const shift = Math.sin(pose.time * 8)
  for (const side of [1, -1]) {
    const hand = { x: 8.6, y: shoulder.y - 1 + side * 2.5 + side * shift * 1.2 }
    limb(path, shoulder, { x: shoulder.x + 2 - side, y: hand.y + 3 }, hand)
  }
}

const cradle = (path: Path2D, shoulder: Point, player: Player) => {
  const seed = { x: heldReach.x, y: handOf(player).y - player.y - player.h + heldReach.y }
  limb(path, shoulder, { x: shoulder.x + 4, y: shoulder.y - 1 }, { x: seed.x - 1, y: seed.y - 9.5 })
  limb(path, shoulder, { x: shoulder.x + 1.5, y: shoulder.y + 7 }, { x: seed.x - 1, y: seed.y + 8 })
}

export const arms = (path: Path2D, pose: Pose, joints: Joints, player: Player) => {
  const shoulder = { x: joints.neck.x, y: joints.neck.y + 2 }
  if (pose.arms === 'windup') {
    windup(path, shoulder, player)
    return
  }
  if (pose.arms === 'hold') {
    cradle(path, shoulder, player)
    return
  }
  if (pose.arms === 'cling') {
    grip(path, shoulder, pose)
    return
  }
  if (pose.arms === 'charge' || pose.arms === 'ears' || pose.arms === 'flinch') {
    atHead(path, shoulder, joints, pose)
    return
  }
  const length = pose.arms === 'aim' || pose.arms === 'stretch' ? aimLength : 7.5
  for (const angle of angles(pose, player)) {
    const { elbow, hand } = reach(shoulder, angle, length)
    limb(path, shoulder, { x: elbow.x + 0.8, y: elbow.y }, hand)
  }
}
