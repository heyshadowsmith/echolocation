import { answer, choose, type DomainCore } from './contracts/controls/controls.generated'
import { Arguments } from './controls.numbers'
const { outputs } = Arguments
const moveThreshold = outputs.read_gesture.gesture.reads_the_touch.distance
const pullReach = outputs.pull_aim.aim.aims_away_from_the_pull.distance
const lingerTime = outputs.leave_threshold.stay.remembers_the_release.seconds
const dragReach = outputs.steer_pad.steering.steers_with_keys_or_the_pad.reach
const { seconds: slowDeath, slow: slowPace } = outputs.pace_time.pace.slows_the_moment_of_death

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

  key_aim: (input) =>
    choose('key_aim', input) === 'aim'
      ? answer('aim', {
          x: Number(input.right) - Number(input.left),
          y: Number(input.down) - Number(input.up),
        })
      : answer('no_aim'),

  pad_aim: (input) => {
    switch (choose('pad_aim', input)) {
      case 'pulled': {
        return answer('pulled', { x: input.aim_x, y: input.aim_y })
      }
      case 'dragged': {
        return answer('dragged', { x: input.move_x, y: input.move_y })
      }
      case 'no_aim': {
        return answer('no_aim')
      }
    }
  },

  map_keys: ({ aiming, jump_key, space, e }) =>
    answer('keys', {
      jump: aiming ? space : jump_key,
      pulse: aiming ? e : space || e,
    }),

  leave_threshold: (input) =>
    choose('leave_threshold', input) === 'leave'
      ? answer('leave', { released: true })
      : answer('stay', {
          released: input.released || (input.lingered >= lingerTime && !input.pressed),
        }),

  steer_pad: ({ left_key, right_key, drag }) =>
    answer('steering', {
      left: left_key || drag < -dragReach,
      right: right_key || drag > dragReach,
    }),

  pace_time: ({ status, status_time }) =>
    answer('pace', { pace: status === 'dead' && status_time < slowDeath ? slowPace : 1 }),

  return_from_death: (input) =>
    choose('return_from_death', input) === 'respawn' ? answer('respawn') : answer('wait'),
} satisfies DomainCore
