export const Arguments = {
  outputs: {
    bounce_pebble: {
      bounced: {
        bounces_back: {
          share: 0.55,
          skid: 0.8,
          impact: 700,
        },
      },
    },
    retire_pebble: {
      flying: {
        flies_on: {
          bounces: 3,
          seconds: 6,
        },
      },
      spent: {
        stops: {
          bounces: 3,
          seconds: 6,
        },
      },
    },
    voice: {
      clap: {
        claps_on_a_long_press: {
          seconds: 0.2,
          full: 1,
        },
      },
      tap: {
        taps_on_a_short_press: {
          seconds: 0.2,
        },
      },
    },
    face_aim: {
      faced: {
        faces_the_aim: {
          dead_zone: 0.1,
        },
      },
    },
    ring_chime: {
      chime: {
        rings_and_pulses: {
          seconds: 0.9,
        },
      },
    },
    cool_arm: {
      arm: {
        rests_after_a_throw: {
          seconds: 0.45,
        },
      },
    },
    reveal: {
      shown: {
        shows_after_a_wave: {
          seconds: 1.3,
        },
      },
    },
    drop_pebble: {
      dropped: {
        falls_under_its_gravity: {
          pull: 1400,
        },
      },
    },
    throw_pebble: {
      thrown: {
        flies_at_throwing_speed: {
          pace: 620,
        },
      },
    },
  },
} as const
