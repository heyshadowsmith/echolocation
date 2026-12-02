export const Arguments = {
  outputs: {
    check_room: {
      room: {
        makes_a_room: {
          alphabet: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
          length: 5,
        },
      },
    },
    pace_share: {
      send: {
        shares_at_its_pace: {
          pose_every: 0.05,
          world_every: 0.05,
        },
      },
    },
    hear_partner: {
      lost: {
        is_gone: {
          silence: 4,
        },
      },
    },
  },
} as const
