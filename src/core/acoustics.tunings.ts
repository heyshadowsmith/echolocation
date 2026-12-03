export const tunings = {
  radius: {
    footstep: 110,
    landing: { base: 140, growth: 190 },
    tap: 210,
    clap: { base: 210, growth: 440 },
    pebble: { base: 90, growth: 240 },
    chime: 360,
    roll: 150,
    flap: 180,
    cry: 480,
    crack: 160,
  },
  chimeRing: 8,
  ink: {
    stone: '#F5F5F5',
    moss: '#3A5A40',
    hazard: '#FF2A4B',
    chime: '#00F0FF',
    exit: '#FFD166',
    hollow: '#C9A66B',
    crystal: '#BFE9FF',
  },
} as const
