export const Arguments = {
  outputs: {
    pad_aim: {
      no_aim: {
        no_pad_aim: {
          aim_reach: 0.2,
          move_reach: 0.35,
        },
      },
      aim: {
        aims_with_the_pad: {
          aim_reach: 0.2,
          move_reach: 0.35,
        },
      },
    },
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
      leave: {
        leaves_on_a_new_press: {
          seconds: 2.5,
        },
      },
      stay: {
        waits_at_the_threshold: {
          seconds: 2.5,
        },
      },
    },
    return_from_death: {
      respawn: {
        comes_back_after_a_death: {
          seconds: 1.2,
        },
      },
      wait: {
        waits_to_come_back: {
          seconds: 1.2,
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
