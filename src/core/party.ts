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

  take_wall: (input) => {
    const none = { struck: false, shattered: false, wipes_ink: false }
    switch (choose('take_wall', input)) {
      case 'struck_at_host': {
        return answer('struck_at_host', { ...none, struck: true })
      }
      case 'opened_at_host': {
        return answer('opened_at_host', { ...none, shattered: true, wipes_ink: true })
      }
      case 'unchanged': {
        return answer('unchanged', none)
      }
    }
  },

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

  check_name: (input) =>
    choose('check_name', input) === 'named'
      ? answer('named', { name: input.name })
      : answer('unnamed'),

  note_footing: (input) =>
    choose('note_footing', input) === 'footing'
      ? answer('footing', { x: input.x, y: input.y })
      : answer('no_footing'),

  place_wanderer: (input) => {
    const chosen = choose('place_wanderer', input)
    if (chosen === 'at_own_footing')
      return answer('at_own_footing', { x: input.own_x, y: input.own_y })
    if (chosen === 'at_start') {
      return answer('at_start', { x: input.start_x, y: input.start_y })
    }
    const away = (partner: (typeof input.partners)[number]) =>
      (partner.footing_x - input.exit_x) ** 2 + (partner.footing_y - input.exit_y) ** 2
    const able = input.partners.filter(
      (partner) => partner.here && partner.alive && !partner.home && partner.has_footing,
    )
    const leader = able.reduce(
      (best, partner) => (away(partner) < away(best) ? partner : best),
      able[0] as (typeof able)[number],
    )
    return answer('beside_partner', { x: leader.footing_x, y: leader.footing_y })
  },

  seat_guest: (input) => {
    if (choose('seat_guest', input) === 'full') return answer('full')
    const free = [0, 1, 2, 3].find((seat) => !input.taken.includes(seat))
    return answer('seated', { seat: free as number })
  },

  paint_player: (input) => answer('painted', { color: input.palette[input.seat] as string }),

  drop_link: (input) =>
    choose('drop_link', input) === 'guest_left' ? answer('guest_left') : answer('room_ends'),
} satisfies DomainCore
