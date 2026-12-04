<script setup lang="ts">
import { inkOf } from '@/core/ink'

const props = defineProps<{ touch: boolean }>()

interface Control {
  action: string
  keys: readonly string[]
  touch: string
  note: string
}

interface Group {
  title: string
  controls: readonly Control[]
}

const groups: readonly Group[] = [
  {
    title: 'Move',
    controls: [
      { action: 'Run', keys: ['A', 'D', '←', '→'], touch: 'Drag the left pad', note: '' },
      {
        action: 'Jump',
        keys: ['W', '↑'],
        touch: 'Jump button',
        note: 'Hold it to jump higher.',
      },
      {
        action: 'Flap',
        keys: ['W', '↑'],
        touch: 'Jump button',
        note: 'Jump again in the air.',
      },
      {
        action: 'Wall jump',
        keys: ['W', '↑'],
        touch: 'Jump button',
        note: 'Jump while you slide down a wall.',
      },
      {
        action: 'Wall run',
        keys: ['A', 'D'],
        touch: 'Run into a wall',
        note: 'Run fast into a wall to run up it a little.',
      },
      {
        action: 'Stomp',
        keys: [],
        touch: 'Land on a creature',
        note: 'Fall onto a creature to squash it and bounce up.',
      },
    ],
  },
  {
    title: 'Sound',
    controls: [
      {
        action: 'Pulse',
        keys: ['Space', 'E', 'Click'],
        touch: 'Tap the sound pad',
        note: 'A short sound. Its echo draws the cave.',
      },
      {
        action: 'Yell',
        keys: ['Hold Space'],
        touch: 'Swipe up and hold',
        note: 'Release to yell. It shows more, and every hunter hears it.',
      },
    ],
  },
  {
    title: 'Pebbles',
    controls: [
      {
        action: 'Throw',
        keys: ['Hold F', '← → ↑ ↓'],
        touch: 'Pull back on the sound pad',
        note: 'Aim, then release. A pebble kills a creature or rings a chime.',
      },
      {
        action: 'Aim with the mouse',
        keys: ['Right button'],
        touch: 'Pull back on the sound pad',
        note: 'Hold the button and point.',
      },
    ],
  },
]

const finds: readonly (readonly [color: string, name: string, note: string])[] = [
  [
    inkOf('exit').color,
    'Echo stone',
    'It calls every few seconds. Find each one to light the cave.',
  ],
  [inkOf('crumble').color, 'Flare', 'Touch it to light the whole cave for a short time.'],
  [inkOf('crumble').color, 'Orange ledge', 'It crumbles soon after you step on it.'],
  [inkOf('hazard').color, 'Red ground', 'It kills you at once.'],
  [inkOf('hollow').color, 'Hollow wall', 'Hit it with a pebble to break it open.'],
  [inkOf('exit').color, 'Exit', 'The gold door. Any sound makes it glow.'],
]
</script>

<template>
  <div class="grid gap-6 text-left text-white/60">
    <section v-for="group in groups" :key="group.title">
      <h3 class="mb-2 tracking-[0.25em] text-white/40 uppercase">{{ group.title }}</h3>
      <dl class="grid gap-2">
        <div
          v-for="control in group.controls"
          :key="control.action"
          class="grid grid-cols-[7.5rem_1fr] gap-x-4"
        >
          <dt class="tracking-widest text-white/80 uppercase">{{ control.action }}</dt>
          <dd class="flex flex-col gap-1">
            <span v-if="props.touch">{{ control.touch }}</span>
            <span v-else-if="control.keys.length > 0" class="flex flex-wrap gap-1">
              <kbd
                v-for="key in control.keys"
                :key="key"
                class="rounded border border-white/25 px-1.5 py-0.5 font-mono text-[0.7rem] text-white/80"
                >{{ key }}</kbd
              >
            </span>
            <span v-if="control.note" class="text-white/45">{{ control.note }}</span>
          </dd>
        </div>
      </dl>
    </section>
    <section>
      <h3 class="mb-2 tracking-[0.25em] text-white/40 uppercase">In the dark</h3>
      <dl class="grid gap-2">
        <div
          v-for="[color, name, note] in finds"
          :key="name"
          class="grid grid-cols-[7.5rem_1fr] gap-x-4"
        >
          <dt class="flex items-center gap-2 tracking-widest text-white/80 uppercase">
            <span class="inline-block size-2 rounded-full" :style="{ background: color }" />
            {{ name }}
          </dt>
          <dd class="text-white/45">{{ note }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>
