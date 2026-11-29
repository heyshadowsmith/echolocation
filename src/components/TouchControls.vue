<script setup lang="ts">
import { ref } from 'vue'
import type { TouchAction } from '@/game/input'

const emit = defineEmits<{
  steer: [axis: number]
  press: [action: TouchAction, down: boolean]
}>()

const knob = ref(0)
const anchor = ref<number | undefined>(undefined)
const reach = 48

const steer = (event: PointerEvent) => {
  if (anchor.value === undefined) return
  const offset = Math.max(-reach, Math.min(reach, event.clientX - anchor.value))
  knob.value = offset
  emit('steer', offset / reach)
}

const grab = (event: PointerEvent) => {
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  anchor.value = event.clientX
  steer(event)
}

const release = () => {
  anchor.value = undefined
  knob.value = 0
  emit('steer', 0)
}

const press = (action: TouchAction, down: boolean) => {
  emit('press', action, down)
}

const actions: readonly { action: TouchAction; label: string }[] = [
  { action: 'pebble', label: 'Pebble' },
  { action: 'pulse', label: 'Pulse' },
  { action: 'jump', label: 'Jump' },
]
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 flex items-end justify-between p-5 select-none"
  >
    <div
      class="pointer-events-auto relative size-32 touch-none rounded-full border border-white/20"
      role="slider"
      aria-label="Move"
      aria-valuemin="-1"
      aria-valuemax="1"
      :aria-valuenow="knob / reach"
      tabindex="-1"
      @pointerdown="grab"
      @pointermove="steer"
      @pointerup="release"
      @pointercancel="release"
    >
      <div
        class="absolute top-1/2 left-1/2 size-12 -translate-y-1/2 rounded-full border border-white/50"
        :style="{ transform: `translate(calc(-50% + ${knob}px), -50%)` }"
      />
    </div>
    <div class="pointer-events-auto flex items-end gap-3">
      <button
        v-for="item in actions"
        :key="item.action"
        type="button"
        class="size-18 touch-none rounded-full border border-white/40 text-[0.65rem] tracking-widest text-white/80 uppercase active:bg-white/15"
        @pointerdown="press(item.action, true)"
        @pointerup="press(item.action, false)"
        @pointercancel="press(item.action, false)"
        @pointerleave="press(item.action, false)"
      >
        {{ item.label }}
      </button>
    </div>
  </div>
</template>
