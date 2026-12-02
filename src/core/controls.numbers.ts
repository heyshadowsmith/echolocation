export const Arguments = {
  outputs: {
    pace_time: {
      pace: {
        slows_the_moment_of_death: {
          seconds: 0.4,
          slow: 0.3,
        },
      },
    },
    pull_aim: {
      aim: {
        aims_away_from_the_pull: {
          distance: 70,
        },
      },
    },
    leave_threshold: {
      stay: {
        remembers_the_release: {
          seconds: 2.5,
        },
      },
    },
    steer_pad: {
      steering: {
        steers_with_keys_or_the_pad: {
          reach: 0.3,
        },
      },
    },
    read_gesture: {
      gesture: {
        reads_the_touch: {
          distance: 16,
        },
      },
    },
  },
} as const
