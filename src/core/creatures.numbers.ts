export const Arguments = {
  definitions: {
    eye_roll: {
      sized_by_kind: {
        nest_radius: 17,
        hatchling_radius: 7,
        eye_radius: 12,
      },
    },
  },
  outputs: {
    roll_eye: {
      rolled: {
        rolls_at_its_speed: {
          pace: 95,
          nest_pace: 0.7,
          hatchling_pace: 1.7,
        },
        clatters_steadily: {
          seconds: 0.42,
        },
      },
    },
    size_body: {
      body_size: {
        sized_by_body: {
          wanderer_w: 18,
          wanderer_h: 30,
          hunter_w: 34,
          hunter_h: 40,
          pebble_size: 6,
        },
      },
    },
    hit_creature: {
      hatched: {
        bursts_into_two: {
          hatchling_radius: 7,
          hatchling_pace: 1.7,
        },
      },
    },
    move_hunter: {
      patrol_step: {
        walks_slowly_on_its_beat: {
          pace: 55,
        },
      },
      arrival: {
        searches_for_a_while: {
          seconds: 1.6,
        },
        arrives: {
          pace: 270,
        },
      },
      charge_step: {
        sprints_toward_the_sound: {
          pace: 270,
        },
        charges_far: {
          pace: 270,
        },
      },
    },
    move_spider: {
      rush_step: {
        rushes_toward_the_sound: {
          pace: 260,
        },
        rushes_far: {
          pace: 260,
        },
      },
      crawl_step: {
        crawls_slowly_on_its_wall: {
          pace: 38,
        },
      },
      lurk: {
        reaches_the_height: {
          pace: 260,
        },
        lurks_for_a_while: {
          seconds: 1.4,
        },
      },
    },
  },
} as const
