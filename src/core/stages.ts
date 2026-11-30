import type { Level, Platform } from './types'

export const bounds = (width: number, height: number): readonly Platform[] => [
  { x: 0, y: 0, w: width, h: 30, mat: 'stone' },
  { x: 0, y: 0, w: 30, h: height, mat: 'stone' },
  { x: width - 30, y: 0, w: 30, h: height, mat: 'stone' },
]

const theHollow: Level = {
  name: 'THE HOLLOW',
  hint: 'Tap to listen. Hold to clap. The ink dries fast.',
  width: 2000,
  height: 800,
  spawn: { x: 80, y: 570 },
  platforms: [
    ...bounds(2000, 800),
    { x: 30, y: 600, w: 400, h: 200, mat: 'stone' },
    { x: 430, y: 770, w: 110, h: 30, mat: 'hazard' },
    { x: 540, y: 600, w: 300, h: 200, mat: 'stone' },
    { x: 600, y: 380, w: 180, h: 24, mat: 'stone' },
    { x: 840, y: 520, w: 160, h: 280, mat: 'stone' },
    { x: 1000, y: 770, w: 140, h: 30, mat: 'hazard' },
    { x: 1040, y: 470, w: 60, h: 20, mat: 'stone' },
    { x: 1140, y: 560, w: 260, h: 240, mat: 'stone' },
    { x: 1180, y: 330, w: 200, h: 24, mat: 'stone' },
    { x: 1400, y: 770, w: 320, h: 30, mat: 'hazard' },
    { x: 1470, y: 500, w: 70, h: 20, mat: 'stone' },
    { x: 1600, y: 450, w: 70, h: 20, mat: 'stone' },
    { x: 1720, y: 400, w: 250, h: 400, mat: 'stone' },
  ],
  chimes: [],
  enemies: [],
  eyes: [],
  exit: { x: 1890, y: 315, w: 44, h: 85 },
}

const velvetSilence: Level = {
  name: 'VELVET SILENCE',
  hint: 'Moss drinks every landing. Throw a pebble. Strike a chime.',
  width: 2400,
  height: 800,
  spawn: { x: 100, y: 570 },
  platforms: [
    ...bounds(2400, 800),
    { x: 30, y: 600, w: 200, h: 200, mat: 'stone' },
    { x: 230, y: 600, w: 340, h: 200, mat: 'moss' },
    { x: 270, y: 330, w: 110, h: 24, mat: 'stone' },
    { x: 570, y: 770, w: 290, h: 30, mat: 'hazard' },
    { x: 620, y: 540, w: 70, h: 20, mat: 'moss' },
    { x: 760, y: 500, w: 70, h: 20, mat: 'stone' },
    { x: 860, y: 560, w: 220, h: 240, mat: 'stone' },
    { x: 1080, y: 770, w: 620, h: 30, mat: 'hazard' },
    { x: 1130, y: 510, w: 80, h: 18, mat: 'stone' },
    { x: 1280, y: 470, w: 80, h: 18, mat: 'stone' },
    { x: 1430, y: 500, w: 80, h: 18, mat: 'stone' },
    { x: 1580, y: 460, w: 70, h: 18, mat: 'stone' },
    { x: 1700, y: 520, w: 140, h: 280, mat: 'stone' },
    { x: 1840, y: 520, w: 220, h: 280, mat: 'moss' },
    { x: 2060, y: 430, w: 120, h: 370, mat: 'stone' },
    { x: 2180, y: 340, w: 190, h: 460, mat: 'stone' },
  ],
  chimes: [
    { x: 1020, y: 310, radius: 16 },
    { x: 1440, y: 280, radius: 16 },
  ],
  enemies: [],
  eyes: [],
  exit: { x: 2290, y: 255, w: 44, h: 85 },
}

const theListener: Level = {
  name: 'THE LISTENER',
  hint: 'They are blind. They hunt the sound, not you.',
  width: 2600,
  height: 800,
  spawn: { x: 80, y: 590 },
  platforms: [
    ...bounds(2600, 800),
    { x: 30, y: 620, w: 260, h: 180, mat: 'stone' },
    { x: 290, y: 660, w: 600, h: 140, mat: 'stone' },
    { x: 360, y: 540, w: 180, h: 18, mat: 'moss' },
    { x: 600, y: 490, w: 200, h: 18, mat: 'moss' },
    { x: 860, y: 440, w: 160, h: 18, mat: 'moss' },
    { x: 890, y: 770, w: 300, h: 30, mat: 'hazard' },
    { x: 1060, y: 420, w: 140, h: 18, mat: 'moss' },
    { x: 1260, y: 400, w: 150, h: 18, mat: 'moss' },
    { x: 1460, y: 400, w: 100, h: 18, mat: 'stone' },
    { x: 1190, y: 600, w: 520, h: 200, mat: 'stone' },
    { x: 1710, y: 510, w: 160, h: 290, mat: 'stone' },
    { x: 1870, y: 770, w: 130, h: 30, mat: 'hazard' },
    { x: 1900, y: 470, w: 80, h: 18, mat: 'moss' },
    { x: 2040, y: 440, w: 300, h: 18, mat: 'moss' },
    { x: 2000, y: 560, w: 380, h: 240, mat: 'stone' },
    { x: 2400, y: 380, w: 170, h: 420, mat: 'stone' },
  ],
  chimes: [{ x: 1480, y: 200, radius: 16 }],
  enemies: [
    { x: 600, y: 620, minX: 300, maxX: 880 },
    { x: 1400, y: 560, minX: 1200, maxX: 1700 },
    { x: 2150, y: 520, minX: 2010, maxX: 2370 },
  ],
  eyes: [],
  exit: { x: 2500, y: 295, w: 44, h: 85 },
}

export const stages: readonly Level[] = [theHollow, velvetSilence, theListener]

export const firstStage: Level = theHollow
