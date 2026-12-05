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
const tapLength = 70

const move = ref<{ anchor: number; offset: number }>()
const action = ref<{ x: number; y: number; dx: number; dy: number; gesture: Gesture }>()
const timers: { tap?: ReturnType<typeof setTimeout> } = {}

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
  if (gesture === 'aim') emit('press', 'pebble', true)
}

const soundDown = (event: PointerEvent) => {
  capture(event)
  action.value = { x: event.clientX, y: event.clientY, dx: 0, dy: 0, gesture: 'pending' }
}

const soundDrag = (event: PointerEvent) => {
  const current = action.value
  if (current === undefined) return
  const drag = { dx: event.clientX - current.x, dy: event.clientY - current.y }
  const gesture = classify(current.gesture, drag)
  if (gesture !== current.gesture) begin(gesture)
  action.value = { ...current, ...drag, gesture }
  if (gesture !== 'aim') return
  const pull = slingshot(drag)
  emit('aim', pull.dx, pull.dy)
}

const tap = () => {
  emit('press', 'pulse', true)
  clearTimeout(timers.tap)
  timers.tap = setTimeout(() => {
    emit('press', 'pulse', false)
  }, tapLength)
}

const releases: Readonly<Record<Gesture, () => void>> = {
  pending: tap,
  pulse: () => {
    emit('press', 'pulse', false)
  },
  aim: () => {
    emit('press', 'pebble', false)
    emit('aim', 0, 0)
  },
}

const soundUp = () => {
  const gesture = action.value?.gesture
  action.value = undefined
  if (gesture !== undefined) releases[gesture]()
}

const jumping = ref(false)

const jumpDown = (event: PointerEvent) => {
  capture(event)
  jumping.value = true
  emit('press', 'jump', true)
}

const jumpUp = () => {
  if (!jumping.value) return
  jumping.value = false
  emit('press', 'jump', false)
}

const knobReach = 34

const mode = computed(() => {
  const gesture = action.value?.gesture
  return gesture === 'pulse' || gesture === 'aim' ? gesture : 'idle'
})

const clampKnob = (value: number) => Math.max(-knobReach, Math.min(knobReach, value / 2))

const knob = computed(() => {
  const current = action.value
  if (current === undefined || mode.value === 'idle') return { x: 0, y: 0 }
  return mode.value === 'pulse'
    ? { x: 0, y: Math.min(0, clampKnob(current.dy)) }
    : { x: clampKnob(current.dx), y: clampKnob(current.dy) }
})

onBeforeUnmount(() => {
  clearTimeout(timers.tap)
})
</script>

<template>
  <div
    class="grid shrink-0 grid-cols-[1.2fr_1fr_0.8fr] gap-3 border-t border-white/10 bg-[#050505] px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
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
      class="relative flex touch-none items-center justify-center overflow-hidden rounded-2xl border border-white/15"
      role="button"
      aria-label="Sound pad"
      tabindex="-1"
      @pointerdown="soundDown"
      @pointermove="soundDrag"
      @pointerup="soundUp"
      @pointercancel="soundUp"
    >
      <div
        class="pointer-events-none absolute top-2 flex flex-col items-center gap-0.5 text-[0.6rem] tracking-[0.25em] uppercase transition-colors"
        :class="mode === 'pulse' ? 'text-white' : 'text-white/40'"
      >
        <svg viewBox="0 0 24 12" class="nudge-up h-3 w-6" aria-hidden="true">
          <path
            d="M4 10 L12 3 L20 10"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        Yell
      </div>
      <svg
        viewBox="0 0 100 100"
        class="pointer-events-none absolute size-28 overflow-visible text-white/60"
      >
        <line
          v-if="mode === 'aim'"
          x1="50"
          y1="50"
          :x2="50 + knob.x"
          :y2="50 + knob.y"
          stroke="currentColor"
          stroke-width="2"
          stroke-dasharray="3 4"
          stroke-linecap="round"
        />
        <g :transform="`translate(${knob.x} ${knob.y})`">
          <circle
            cx="50"
            cy="50"
            r="16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            :class="mode === 'idle' ? '' : 'text-white'"
          />
          <circle
            v-if="mode === 'pulse'"
            class="charge text-white"
            cx="50"
            cy="50"
            r="22"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            transform="rotate(-90 50 50)"
          />
        </g>
      </svg>
      <div
        class="pointer-events-none absolute bottom-2 flex flex-col items-center gap-0.5 text-[0.6rem] tracking-[0.25em] uppercase transition-colors"
        :class="mode === 'aim' ? 'text-white' : 'text-white/40'"
      >
        Pebble
        <svg viewBox="0 0 24 12" class="nudge-down h-3 w-6" aria-hidden="true">
          <path
            d="M4 2 L12 9 L20 2"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </div>
    </div>
    <div
      class="relative flex touch-none items-center justify-center rounded-2xl border transition-colors"
      :class="jumping ? 'border-white/60 bg-white/10' : 'border-white/15'"
      role="button"
      aria-label="Jump"
      tabindex="-1"
      @pointerdown="jumpDown"
      @pointerup="jumpUp"
      @pointercancel="jumpUp"
    >
      <svg viewBox="0 0 100 100" class="pointer-events-none absolute size-16 text-white/50">
        <path
          d="M30 62 L50 40 L70 62"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span
        class="absolute bottom-2 px-2 text-center text-[0.6rem] tracking-[0.25em] text-white/35 uppercase"
      >
        Jump
      </span>
    </div>
  </div>
</template>

<style scoped>
.charge {
  stroke-dasharray: 138.2;
  stroke-dashoffset: 138.2;
  animation: charge 1.2s linear forwards;
}

.nudge-up {
  animation: nudge-up 1.8s ease-in-out infinite;
}

.nudge-down {
  animation: nudge-down 1.8s ease-in-out infinite;
}

@keyframes charge {
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes nudge-up {
  50% {
    transform: translateY(-3px);
  }
}

@keyframes nudge-down {
  50% {
    transform: translateY(3px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .nudge-up,
  .nudge-down {
    animation: none;
  }
}
</style>
