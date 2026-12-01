import { inkOf } from '@/core/ink'
import { tuning } from '@/core/tuning'
import type { Eye } from '@/core/types'

type Context = CanvasRenderingContext2D

const at = (eye: Eye, angle: number, distance: number) => ({
  x: Math.sin(eye.spin + angle) * distance,
  y: -Math.cos(eye.spin + angle) * distance,
})

const veins = (eye: Eye): Path2D => {
  const path = new Path2D()
  for (const angle of [2.1, 2.9, 3.6, 4.3]) {
    const rim = at(eye, angle, eye.radius - 0.5)
    const bend = at(eye, angle + 0.25, eye.radius * 0.62)
    const tip = at(eye, angle - 0.1, eye.radius * 0.42)
    path.moveTo(rim.x, rim.y)
    path.lineTo(bend.x, bend.y)
    path.lineTo(tip.x, tip.y)
  }
  return path
}

const ball = (eye: Eye): Path2D => {
  const path = new Path2D()
  path.arc(0, 0, eye.radius, 0, Math.PI * 2)
  return path
}

const iris = (eye: Eye): readonly [Path2D, Path2D] => {
  const center = at(eye, 0, eye.radius * 0.45)
  const ring = new Path2D()
  ring.arc(center.x, center.y, eye.radius * 0.4, 0, Math.PI * 2)
  const pupil = new Path2D()
  pupil.arc(center.x, center.y, eye.radius * 0.17, 0, Math.PI * 2)
  return [ring, pupil]
}

const streaks = (eye: Eye): Path2D => {
  const path = new Path2D()
  for (const lift of [-5, 2, 7]) {
    const start = -eye.dir * (eye.radius + 4)
    path.moveTo(start, lift)
    path.lineTo(start - eye.dir * (6 + Math.abs(lift)), lift)
  }
  return path
}

const brood = (eye: Eye): Path2D => {
  const path = new Path2D()
  for (const [index, angle] of [2.4, 3.2, 4].entries()) {
    const egg = at(eye, angle, eye.radius * 0.55)
    const size = 2.2 + Math.sin(eye.spin * 2 + index) * 0.5
    path.moveTo(egg.x + size, egg.y)
    path.arc(egg.x, egg.y, size, 0, Math.PI * 2)
  }
  return path
}

export const drawEye = (context: Context, eye: Eye) => {
  const seen = eye.revealed / tuning.hunterRevealTime
  if (seen <= 0) return
  const [ring, pupil] = iris(eye)
  context.save()
  context.translate(eye.x, eye.y)
  context.lineWidth = 1.6
  context.lineCap = 'round'
  context.globalAlpha = seen
  context.strokeStyle = inkOf('stone').color
  context.stroke(ball(eye))
  context.globalAlpha = seen * 0.5
  context.stroke(streaks(eye))
  context.globalAlpha = seen * 0.8
  context.strokeStyle = inkOf('hazard').color
  context.lineWidth = 0.9
  context.stroke(veins(eye))
  if (eye.nest === true) context.stroke(brood(eye))
  context.globalAlpha = seen
  context.lineWidth = 1.6
  context.stroke(ring)
  context.fillStyle = inkOf('stone').color
  context.fill(pupil)
  context.restore()
}
