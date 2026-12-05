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

interface Lesson {
  need: number
  text: string
  touch: string
}

const lesson = (need: number, text: string, touch: string): Lesson => ({ need, text, touch })

const lessons: readonly Lesson[] = [
  lesson(
    40,
    'Tap Space to pulse. Its echo draws the cave for a moment.',
    'Tap the sound pad to pulse. Its echo draws the cave for a moment.',
  ),
  lesson(
    700,
    'Press W or up to jump. Hold it to jump higher.',
    'Touch the jump button. Hold it to jump higher.',
  ),
  lesson(
    1000,
    'Jump, then jump again in the air to flap over the red ground.',
    'Jump, then touch jump again in the air to flap over the red ground.',
  ),
  lesson(
    1700,
    'Jump between the two walls. Jump again as you slide down each wall.',
    'Jump between the two walls. Touch jump again as you slide down each wall.',
  ),
  lesson(
    2400,
    'Jump onto the high step. Flap at the top of the jump to get more height.',
    'Jump onto the high step. Touch jump again at the top to get more height.',
  ),
  lesson(
    2890,
    'Orange ledges crumble soon after you step on them. Keep moving.',
    'Orange ledges crumble soon after you step on them. Keep moving.',
  ),
  lesson(
    3700,
    'A hunter hears every sound and charges at it. This one only listens. Drop onto it to squash it.',
    'A hunter hears every sound and charges at it. This one only listens. Drop onto it to squash it.',
  ),
  lesson(
    4100,
    'Or hold F, aim with the arrows and release to throw a pebble at it.',
    'Or pull back on the sound pad and release to throw a pebble at it.',
  ),
  lesson(
    4600,
    'A pebble breaks a hollow wall. Hold Space to yell, then release, to see it.',
    'A pebble breaks a hollow wall. Swipe up and hold to yell, then release, to see it.',
  ),
  lesson(
    4860,
    'Echo stones call every few seconds. Find each one to light the cave.',
    'Echo stones call every few seconds. Find each one to light the cave.',
  ),
  lesson(
    5120,
    'Pick up the crackling storm seed, then hold F, aim and release to throw it. Lightning lights the cave.',
    'Pick up the crackling storm seed, then pull back on the sound pad and release to throw it. Lightning lights the cave.',
  ),
]

const lead = 260
const start = (index: number, need: number): number => (index === 0 ? 40 : need - lead)

const hints: readonly Hint[] = lessons.map((item, index) => {
  const left = start(index, item.need)
  const next = lessons[index + 1]
  const right = next === undefined ? width - 40 : next.need - lead
  return { x: left, y: 40, w: right - left, h: height - 40, text: item.text, touch: item.touch }
})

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
