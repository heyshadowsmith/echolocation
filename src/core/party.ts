import { answer, choose, type DomainCore } from './contracts/party/party.generated'

export const party = {
  check_room: (input) =>
    choose('check_room', input) === 'room'
      ? answer('room', { code: input.code })
      : answer('bad_room'),

  greet: (input) => (choose('greet', input) === 'welcome' ? answer('welcome') : answer('mismatch')),

  split_roles: (input) =>
    choose('split_roles', input) === 'host_role'
      ? answer('host_role', { runs_world: true })
      : answer('guest_role', { runs_world: false }),

  pace_share: (input) =>
    choose('pace_share', input) === 'send'
      ? answer('send', { since: 0 })
      : answer('hold', { since: input.since }),

  accept_world: (input) =>
    choose('accept_world', input) === 'newer' ? answer('newer') : answer('stale'),

  hear_partner: (input) =>
    choose('hear_partner', input) === 'present' ? answer('present') : answer('lost'),

  forward_sound: (input) =>
    choose('forward_sound', input) === 'forward' ? answer('forward') : answer('keep'),

  finish_level: (input) =>
    choose('finish_level', input) === 'finished' ? answer('finished') : answer('waiting'),

  follow_level: (input) => {
    switch (choose('follow_level', input)) {
      case 'end_together': {
        return answer('end_together')
      }
      case 'go_deeper': {
        return answer('go_deeper', { depth: input.theirs })
      }
      case 'stay': {
        return answer('stay', { depth: input.ours })
      }
    }
  },
} satisfies DomainCore
