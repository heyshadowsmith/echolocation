export const tunings = {
  hunter: { patrol: 55, charge: 270, search: 1.6 },
  spider: { crawl: 38, rush: 260, lurk: 1.4 },
  eye: {
    pace: 95,
    nestPace: 0.7,
    hatchlingPace: 1.7,
    clatter: 0.42,
    radius: { eye: 12, nest: 17, hatchling: 7 },
  },
  stomp: { bounce: 430, reach: 16 },
  body: {
    wanderer: { w: 18, h: 30 },
    hunter: { w: 34, h: 40 },
    pebble: { w: 6, h: 6 },
  },
} as const
