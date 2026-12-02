import { answer, type DomainCore } from './contracts/party/party.generated'
import { Arguments } from './party.numbers'
const { outputs } = Arguments
const room = outputs.check_room.room.makes_a_room
const pace = outputs.pace_share.send.shares_at_its_pace
const silence = outputs.hear_partner.lost.is_gone.silence

const everyOf = (kind: 'pose' | 'world'): number =>
  kind === 'pose' ? pace.pose_every : pace.world_every

const isRoom = (code: string): boolean =>
  code.length === room.length && code.split('').every((letter) => room.alphabet.includes(letter))

export const party = {
  check_room: ({ code }) =>
    isRoom(code) ? answer('room', { code }) : answer('bad_room', { code }),

  greet: ({ ours, theirs }) =>
    ours === theirs ? answer('welcome', { version: ours }) : answer('mismatch', { ours, theirs }),

  split_roles: ({ hosting }) =>
    hosting
      ? answer('host_role', { runs_world: true })
      : answer('guest_role', { runs_world: false }),

  pace_share: ({ kind, since }) =>
    since >= everyOf(kind) ? answer('send', { since: 0 }) : answer('hold', { since }),

  accept_world: ({ last, seq, same_level }) =>
    same_level && seq > last ? answer('newer', { last: seq }) : answer('stale', { last }),

  hear_partner: ({ silent_for }) =>
    silent_for < silence ? answer('present', { silent_for }) : answer('lost', { silent_for }),

  forward_sound: ({ heard }) => (heard ? answer('keep', { heard }) : answer('forward', { heard })),

  finish_level: ({ home, partner_home, partner_present }) =>
    home && (partner_home || !partner_present)
      ? answer('finished', { home })
      : answer('waiting', { home }),

  follow_level: ({ ours, theirs, won }) => {
    if (won) return answer('end_together', { won })
    return theirs > ours ? answer('go_deeper', { depth: theirs }) : answer('stay', { depth: ours })
  },
} satisfies DomainCore
