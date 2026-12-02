export const Arguments = {
  outputs: {
    count_chunks: {
      chunk_count: {
        grows_with_depth: {
          most: 12,
          first: 4,
        },
      },
    },
    choose_chunk: {
      chunk: {
        opens_gently: {
          early: 2,
          deep: 3,
        },
      },
    },
    crumble_ledge: {
      cracks: {
        cracks_under_the_player: {
          crack_time: 0.55,
        },
      },
      collapses: {
        collapses_for_a_while: {
          return_time: 3.5,
        },
      },
    },
  },
} as const
