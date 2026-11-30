import type { Joints } from './player-limbs'
import type { Pose } from './player-pose'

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

const ears = (path: Path2D, pose: Pose, joints: Joints) => {
  const { head } = joints
  const sweep = -pose.look * pose.speed * 3
  for (const [side, height] of [
    [-1, 13],
    [1, 12],
  ] as const) {
    const twitch = Math.sin(pose.time * 3 + side) * 0.8
    path.moveTo(head.x + side * 1.2 - 1.5, head.y - 3.6)
    path.quadraticCurveTo(
      head.x + side * 3.5 + sweep,
      head.y - height * 0.6,
      head.x + side * 2.5 + sweep + twitch,
      head.y - height,
    )
    path.quadraticCurveTo(
      head.x + side * 1.5 + sweep * 0.5,
      head.y - height * 0.5,
      head.x + side * 1.2 + 1.5,
      head.y - 3.9,
    )
  }
}

const wings = (path: Path2D, pose: Pose, joints: Joints) => {
  const { neck } = joints
  const flap = pose.grounded ? Math.sin(pose.time * 2) * 0.6 : Math.sin(pose.time * 18) * 3
  path.moveTo(neck.x - 1, neck.y + 1)
  path.quadraticCurveTo(-11, neck.y - 5 - flap, -9, neck.y + 9)
  path.quadraticCurveTo(-5, neck.y + 6, neck.x - 1, neck.y + 5)
}

export const headgear = (path: Path2D, pose: Pose, joints: Joints) => {
  hood(path, pose, joints)
  ears(path, pose, joints)
  wings(path, pose, joints)
}
