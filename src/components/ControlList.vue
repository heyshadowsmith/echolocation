<script setup lang="ts">
const props = defineProps<{ touch: boolean }>()

const keyboard: readonly (readonly [string, string])[] = [
  ['Move', 'A and D, or the arrows'],
  ['Jump', 'W or up'],
  ['Flap', 'W or up again in the air'],
  ['Wall jump', 'W or up while you slide down a wall'],
  ['Pulse', 'tap Space, E or click'],
  ['Clap', 'hold Space, then release'],
  ['Pebble', 'hold F, aim with the arrows, release'],
  ['Jump while aiming', 'Space, while F is held'],
  ['Aim', 'or hold the right button and point'],
]

const touchscreen: readonly (readonly [string, string])[] = [
  ['Move', 'drag on the left pad'],
  ['Jump', 'touch the jump button, hold to go higher'],
  ['Flap', 'touch it again in the air'],
  ['Wall jump', 'touch it while you slide down a wall'],
  ['Pulse', 'tap or swipe up on the sound pad'],
  ['Clap', 'swipe up and hold, then release'],
  ['Pebble', 'pull back on the sound pad, release'],
  ['Jump while aiming', 'touch the jump button'],
]
</script>

<template>
  <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-left text-white/60">
    <template v-for="[action, keys] in props.touch ? touchscreen : keyboard" :key="action">
      <dt class="tracking-widest text-white/40 uppercase">{{ action }}</dt>
      <dd>{{ keys }}</dd>
    </template>
  </dl>
</template>
