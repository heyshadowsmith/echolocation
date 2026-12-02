export const Arguments = {
  outputs: {
    frame_threshold: {
      view: {
        pulls_back_over_the_cave: {
          pull: 2,
          sparse_at: 1.5,
          thicken: 0.8,
        },
      },
    },
    snap_to_beat: {
      beat: {
        waits_for_the_grid: {
          tempo: 72,
          slices: 8,
        },
      },
    },
    sweep_cave: {
      sweep: {
        sweeps_the_whole_cave: {
          speed: 720,
          seconds: 2,
          lasts: 3600,
        },
      },
    },
    measure_danger: {
      danger: {
        rises_with_the_nearest_threat: {
          charge_threat: 1,
          search_threat: 0.7,
          patrol_threat: 0.35,
          hunter_reach: 320,
          rush_threat: 0.8,
          spider_threat: 0.5,
          spider_reach: 260,
          eye_threat: 0.5,
          eye_reach: 260,
        },
      },
    },
    fade_wave: {
      spreading: {
        still_spreads: {
          speed: 720,
          margin: 60,
        },
      },
      faded: {
        has_faded: {
          speed: 720,
          margin: 60,
        },
      },
    },
    light_ridges: {
      lit: {
        lights_the_ridges: {
          loud: 400,
          softest: 0.4,
          quietest: 210,
          span: 440,
        },
      },
      unlit: {
        leaves_the_ridges_dark: {
          loud: 400,
        },
      },
    },
    plan_ink: {
      ink_plan: {
        casts_rays_for_its_size: {
          density: 0.4,
          fewest: 48,
          most: 240,
          lasts: 4,
        },
      },
    },
    glow_ridges: {
      ridge_light: {
        fades_slowly: {
          rise: 0.3,
          fade: 8,
        },
      },
    },
    light_exit: {
      glow: {
        glows_after_a_wave: {
          seconds: 2.5,
        },
      },
    },
    keep_strokes: {
      kept: {
        keeps_the_newest: {
          most_strokes: 5000,
        },
      },
    },
    place_note: {
      note: {
        follows_the_scale: {
          scales: {
            minor: [0, 3, 5, 7, 10],
            dorian: [0, 2, 3, 5, 7, 9, 10],
            phrygian: [0, 1, 3, 5, 7, 8, 10],
            lydian: [0, 2, 4, 6, 7, 9, 11],
            wholetone: [0, 2, 4, 6, 8, 10],
          },
        },
      },
    },
    join_hits: {
      joins: {
        joins_near_hits: {
          gap: 48,
        },
      },
    },
    chord_at: {
      chord: {
        follows_the_progression: {
          progressions: {
            minor: [0, 3, 1, 4],
            dorian: [0, 6, 3, 4],
            phrygian: [0, 1, 6, 5],
            lydian: [0, 1, 5, 1],
            wholetone: [0, 1, 2, 1],
          },
        },
      },
    },
    order_echoes: {
      echo_order: {
        rings_in_order: {
          limit: 8,
        },
      },
    },
  },
} as const
