import type { Hint, Level, Platform } from './types'

const stone = (x: number, y: number, w: number, h: number): Platform => ({
  x,
  y,
  w,
  h,
  mat: 'stone',
})

const width = 5440
const height = 900
const floor = 700
const shelf = 610
const high = 310
const top = 190

const platforms: readonly Platform[] = [
  stone(0, 0, width, 40),
  stone(0, 0, 40, height),
  stone(width - 40, 0, 40, height),
  stone(40, floor, 660, height - floor),
  stone(700, shelf, 300, height - shelf),
  { x: 1000, y: 860, w: 220, h: 40, mat: 'hazard' },
  stone(1220, shelf, 630, height - shelf),
  stone(1700, high, 40, 250),
  stone(1850, high, 550, height - high),
  stone(2400, top, 400, height - top),
  { x: 2800, y: 860, w: 480, h: 40, mat: 'hazard' },
  { x: 2890, y: top, w: 100, h: 20, mat: 'stone', crumble: true },
  { x: 3060, y: top, w: 100, h: 20, mat: 'stone', crumble: true },
  stone(3280, top, 420, height - top),
  stone(3700, floor, 900, height - floor),
  stone(4600, 40, 40, 360),
  { x: 4600, y: 400, w: 40, h: 300, mat: 'hollow' },
  stone(4640, floor, width - 4680, height - floor),
]

const hint = (x: number, w: number, text: string, touch: string): Hint => ({
  x,
  y: 40,
  w,
  h: height - 40,
  text,
  touch,
})

const hints: readonly Hint[] = [
  hint(
    40,
    560,
    'Tap Space to pulse. Its echo draws the cave for a moment.',
    'Tap the sound pad to pulse. Its echo draws the cave for a moment.',
  ),
  hint(
    600,
    400,
    'Press W or up to jump. Hold it to jump higher.',
    'Touch the jump button. Hold it to jump higher.',
  ),
  hint(
    1000,
    400,
    'Jump, then jump again in the air to flap over the red ground.',
    'Jump, then touch jump again in the air to flap over the red ground.',
  ),
  hint(
    1400,
    450,
    'Jump between the two walls. Jump again as you slide down each wall.',
    'Jump between the two walls. Touch jump again as you slide down each wall.',
  ),
  hint(
    1850,
    550,
    'Jump onto the high step. Flap at the top of the jump to get more height.',
    'Jump onto the high step. Touch jump again at the top to get more height.',
  ),
  hint(
    2400,
    880,
    'Orange ledges crumble soon after you step on them. Keep moving.',
    'Orange ledges crumble soon after you step on them. Keep moving.',
  ),
  hint(
    3280,
    420,
    'A hunter hears every sound and charges at it. This one only listens. Drop onto it to squash it.',
    'A hunter hears every sound and charges at it. This one only listens. Drop onto it to squash it.',
  ),
  hint(
    3700,
    700,
    'Or hold F, aim with the arrows and release to throw a pebble at it.',
    'Or pull back on the sound pad and release to throw a pebble at it.',
  ),
  hint(
    4400,
    200,
    'A pebble breaks a hollow wall. Hold Space to yell, then release, to see it.',
    'A pebble breaks a hollow wall. Swipe up and hold to yell, then release, to see it.',
  ),
  hint(
    4640,
    380,
    'Echo stones call every few seconds. Find each one to light the cave.',
    'Echo stones call every few seconds. Find each one to light the cave.',
  ),
  hint(
    5020,
    380,
    'Pick up the crackling storm seed, then hold F, aim and release to throw it. Lightning lights the cave.',
    'Pick up the crackling storm seed, then pull back on the sound pad and release to throw it. Lightning lights the cave.',
  ),
]

export const tutorial: Level = {
  name: 'TUTORIAL · THE FIRST ECHO',
  width,
  height,
  spawn: { x: 100, y: floor - 30 },
  platforms,
  chimes: [],
  enemies: [{ x: 4000, y: floor - 40, minX: 3720, maxX: 4400 }],
  eyes: [],
  spiders: [],
  stones: [{ x: 4860, y: floor - 20 }],
  storms: [{ x: 5120, y: floor - 20 }],
  halls: [],
  darks: [],
  theme: 'stone',
  key: { root: 0, mode: 'minor' },
  exit: { x: 5320, y: floor - 85, w: 44, h: 85 },
  faults: [],
  hints,
  lesson: true,
}
