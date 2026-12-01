import { answer, type DomainCore } from './contract/controls/controls.generated'

const moveThreshold = 16
const pullReach = 70
const aimReach = 0.2
const moveReach = 0.35
const lingerTime = 2.5
const dragReach = 0.3
const slowDeath = 0.4
const slowPace = 0.3
const restartDelay = 1.2

const readTouch = (gesture: 'pending' | 'pulse' | 'aim', dx: number, dy: number) => {
  if (gesture !== 'pending' || Math.hypot(dx, dy) < moveThreshold) return gesture
  return dy < 0 && Math.abs(dy) > Math.abs(dx) ? 'pulse' : 'aim'
}

export const controls = {
  read_gesture: ({ gesture, dx, dy }) => answer('gesture', { gesture: readTouch(gesture, dx, dy) }),

  pull_aim: ({ dx, dy }) => {
    const length = Math.max(1, Math.hypot(dx, dy))
    const pull = Math.min(1, length / pullReach)
    return answer('aim', { x: (-dx / length) * pull, y: (-dy / length) * pull })
  },

  key_aim: ({ left, right, up, down }) => {
    const x = Number(right) - Number(left)
    const y = Number(down) - Number(up)
    return x === 0 && y === 0 ? answer('no_aim', { x: 0, y: 0 }) : answer('aim', { x, y })
  },

  pad_aim: ({ aim_x, aim_y, move_x, move_y }) => {
    if (Math.hypot(aim_x, aim_y) > aimReach) return answer('aim', { x: aim_x, y: aim_y })
    return Math.hypot(move_x, move_y) > moveReach
      ? answer('aim', { x: move_x, y: move_y })
      : answer('no_aim', { x: 0, y: 0 })
  },

  map_keys: ({ aiming, jump_key, space, e }) =>
    answer('keys', {
      jump: aiming ? space : jump_key,
      pulse: aiming ? e : space || e,
    }),

  leave_threshold: ({ lingered, released, pressed }) => {
    const settled = lingered >= lingerTime
    return settled && released && pressed
      ? answer('leave', { released: true })
      : answer('stay', { released: released || (settled && !pressed) })
  },

  steer_pad: ({ left_key, right_key, drag }) =>
    answer('steering', {
      left: left_key || drag < -dragReach,
      right: right_key || drag > dragReach,
    }),

  pace_time: ({ status, status_time }) =>
    answer('pace', { pace: status === 'dead' && status_time < slowDeath ? slowPace : 1 }),

  return_from_death: ({ status, status_time }) =>
    status === 'dead' && status_time > restartDelay
      ? answer('respawn', { waited: status_time })
      : answer('wait', { waited: status_time }),
} satisfies DomainCore
