<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { classify, slingshot, type Gesture } from '@/game/gestures'
import type { TouchAction } from '@/game/input'

const emit = defineEmits<{
  steer: [x: number, y: number]
  aim: [x: number, y: number]
  press: [action: TouchAction, down: boolean]
}>()

const reach = 50
const jumpDelay = 80
const tapLength = 70

const move = ref<{ anchor: number; offset: number }>()
const action = ref<{
  x: number
  y: number
  dx: number
  dy: number
  gesture: Gesture
  start: number
}>()
const timers: { hold?: ReturnType<typeof setTimeout>; tap?: ReturnType<typeof setTimeout> } = {}

const capture = (event: PointerEvent) => {
  try {
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  } catch {
    return
  }
}

const moveDown = (event: PointerEvent) => {
  capture(event)
  move.value = { anchor: event.clientX, offset: 0 }
}

const moveDrag = (event: PointerEvent) => {
  if (move.value === undefined) return
  const offset = Math.max(-reach, Math.min(reach, event.clientX - move.value.anchor))
  move.value = { ...move.value, offset }
  emit('steer', offset / reach, 0)
}

const moveUp = () => {
  move.value = undefined
  emit('steer', 0, 0)
}

const begin = (gesture: Gesture) => {
  if (gesture === 'pulse') emit('press', 'pulse', true)
  if (gesture === 'jump') emit('press', 'jump', true)
  if (gesture === 'aim') emit('press', 'pebble', true)
}

const actionDown = (event: PointerEvent) => {
  capture(event)
  action.value = {
    x: event.clientX,
    y: event.clientY,
    dx: 0,
    dy: 0,
    gesture: 'pending',
    start: event.timeStamp,
  }
  clearTimeout(timers.hold)
  timers.hold = setTimeout(() => {
    if (action.value?.gesture !== 'pending') return
    action.value = { ...action.value, gesture: 'jump' }
    begin('jump')
  }, jumpDelay)
}

const actionDrag = (event: PointerEvent) => {
  const current = action.value
  if (current === undefined) return
  const drag = { dx: event.clientX - current.x, dy: event.clientY - current.y }
  const gesture = classify(current.gesture, drag, (event.timeStamp - current.start) / 1000)
  if (gesture !== current.gesture && current.gesture === 'jump') emit('press', 'jump', false)
  if (gesture !== current.gesture) begin(gesture)
  action.value = { ...current, ...drag, gesture }
  if (gesture !== 'aim') return
  const pull = slingshot(drag)
  emit('aim', pull.dx, pull.dy)
}

const tap = () => {
  emit('press', 'jump', true)
  clearTimeout(timers.tap)
  timers.tap = setTimeout(() => {
    emit('press', 'jump', false)
  }, tapLength)
}

const releases: Readonly<Record<Gesture, () => void>> = {
  pending: tap,
  moving: tap,
  pulse: () => {
    emit('press', 'pulse', false)
  },
  jump: () => {
    emit('press', 'jump', false)
  },
  aim: () => {
    emit('press', 'pebble', false)
    emit('aim', 0, 0)
  },
}

const actionUp = () => {
  clearTimeout(timers.hold)
  const gesture = action.value?.gesture
  action.value = undefined
  if (gesture !== undefined) releases[gesture]()
}

const band = computed(() => {
  const current = action.value
  return current?.gesture === 'aim'
    ? { x2: 50 + current.dx / 2, y2: 50 + current.dy / 2 }
    : undefined
})

onBeforeUnmount(() => {
  clearTimeout(timers.hold)
  clearTimeout(timers.tap)
})
</script>

<template>
  <div
    class="grid shrink-0 grid-cols-2 gap-3 border-t border-white/10 bg-[#050505] px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
  >
    <div
      class="relative flex touch-none flex-col items-center justify-center rounded-2xl border border-white/15"
      role="slider"
      aria-label="Move"
      aria-valuemin="-1"
      aria-valuemax="1"
      :aria-valuenow="(move?.offset ?? 0) / reach"
      tabindex="-1"
      @pointerdown="moveDown"
      @pointermove="moveDrag"
      @pointerup="moveUp"
      @pointercancel="moveUp"
    >
      <div class="relative h-1 w-3/4 rounded-full bg-white/15">
        <div
          class="absolute top-1/2 left-1/2 size-10 rounded-full border border-white/60"
          :style="{ transform: `translate(calc(-50% + ${move?.offset ?? 0}px), -50%)` }"
        />
      </div>
      <span class="absolute bottom-2 text-[0.6rem] tracking-[0.25em] text-white/35 uppercase">
        Drag to move
      </span>
    </div>
    <div
      class="relative flex touch-none items-center justify-center rounded-2xl border border-white/15"
      role="button"
      aria-label="Action pad"
      tabindex="-1"
      @pointerdown="actionDown"
      @pointermove="actionDrag"
      @pointerup="actionUp"
      @pointercancel="actionUp"
    >
      <svg viewBox="0 0 100 100" class="pointer-events-none absolute size-24 text-white/50">
        <circle cx="50" cy="50" r="18" fill="none" stroke="currentColor" stroke-width="1.5" />
        <line
          v-if="band"
          x1="50"
          y1="50"
          :x2="band.x2"
          :y2="band.y2"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
      <span
        class="absolute bottom-2 px-2 text-center text-[0.6rem] tracking-[0.15em] text-white/35 uppercase"
      >
        Tap jump, again to flap · swipe up pulse, hold to clap · pull pebble
      </span>
    </div>
  </div>
</template>
