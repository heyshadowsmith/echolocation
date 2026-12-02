export const Arguments = {
  outputs: {
    take_off: {
      wall_kick: {
        kick_goes_up_and_away: {
          rise: 620,
          push: 270,
          seconds: 0.2,
        },
      },
      flap: {
        flap_is_a_small_hop: {
          rise: 540,
        },
      },
      jump: {
        jump_is_full: {
          rise: 700,
        },
      },
    },
    fall: {
      falling: {
        falls_with_gravity: {
          accel: 2100,
          cap: 1300,
        },
      },
    },
    steer: {
      run: {
        accelerates_toward_the_target: {
          speed: 230,
          ground_accel: 2600,
          air_accel: 1500,
        },
      },
    },
    land: {
      thud: {
        grows_with_the_fall: {
          speed: 200,
          cap: 1300,
        },
      },
    },
    count_grace: {
      grace: {
        keeps_a_moment_of_grace: {
          buffer_time: 0.12,
          coyote_time: 0.09,
        },
      },
    },
    grip_wall: {
      cling: {
        slides_slowly: {
          speed: 60,
        },
      },
    },
  },
  operations: {
    cut_jump: {
      cuts_or_keeps: {
        share: 0.45,
      },
    },
  },
} as const
