<script setup lang="ts">
import { Button } from '@ui-sdk/vue/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'
import { stages } from '@/core/stages'

const props = defineProps<{
  escaped: boolean
  shared: { seed: number; depth: number } | undefined
  touch: boolean
  fullscreen: boolean
}>()

const emit = defineEmits<{
  start: [index: number]
  descend: []
  explore: []
  replay: []
  fullscreen: []
}>()

const number = (index: number) => String(index + 1).padStart(2, '0')

const keyboard: readonly (readonly [string, string])[] = [
  ['Move', 'A and D, or the arrows'],
  ['Jump', 'W or up'],
  ['Flap', 'W or up again in the air'],
  ['Pulse', 'tap Space, E or click'],
  ['Clap', 'hold Space, then release'],
  ['Pebble', 'hold F, aim with the arrows, release'],
  ['Aim', 'or hold the right button and point'],
]

const touchscreen: readonly (readonly [string, string])[] = [
  ['Move', 'drag on the left pad'],
  ['Jump', 'touch the jump button, hold to go higher'],
  ['Flap', 'touch it again in the air'],
  ['Pulse', 'tap or swipe up on the sound pad'],
  ['Clap', 'swipe up and hold, then release'],
  ['Pebble', 'pull back on the sound pad, release'],
]

const item =
  'flex h-auto min-h-0 w-full items-baseline justify-start gap-4 rounded-none border-0 border-b border-white/10 bg-transparent px-0 py-3 text-left text-sm leading-normal tracking-widest text-[#F5F5F5] uppercase shadow-none transition-colors hover:border-white/40 hover:bg-transparent hover:text-white focus-visible:border-white/60'
</script>

<template>
  <section class="absolute inset-0 overflow-y-auto bg-[#050505]">
    <div
      class="mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-12 px-6 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))] portrait:justify-between portrait:gap-8"
    >
      <header class="flex flex-col items-center gap-4 text-center">
        <h1 class="text-3xl font-bold tracking-[0.2em] sm:text-6xl sm:tracking-[0.3em]">
          ECHOLOCATION
        </h1>
        <p v-if="props.escaped" class="text-[#FFD166]">
          You found the way out. Every sound you made, you survived.
        </p>
        <p v-else class="text-white/50">Sound is your only light. The hunters listen too.</p>
      </header>

      <div class="grid gap-10 sm:grid-cols-2">
        <nav aria-label="Stages">
          <h2 class="mb-2 text-xs tracking-[0.25em] text-white/40 uppercase">Stages</h2>
          <ul>
            <li v-for="(stage, index) in stages" :key="stage.name">
              <Button
                :class="item"
                :aria-label="`Stage ${number(index)} · ${stage.name}`"
                @click="emit('start', index)"
              >
                <span class="text-white/35">{{ number(index) }}</span>
                {{ stage.name }}
              </Button>
            </li>
          </ul>
        </nav>

        <nav aria-label="Caverns">
          <h2 class="mb-2 text-xs tracking-[0.25em] text-white/40 uppercase">Caverns</h2>
          <ul class="flex flex-col gap-1">
            <li>
              <Button :class="[item, 'text-[#FFD166]']" @click="emit('descend')">
                Endless descent
              </Button>
              <p class="pt-1 pb-2 text-xs text-white/40">Each exit leads one level deeper.</p>
            </li>
            <li>
              <Button :class="item" @click="emit('explore')">Random cavern</Button>
              <p class="pt-1 pb-2 text-xs text-white/40">
                A new cave each time. Copy the address to share it.
              </p>
            </li>
            <li v-if="props.shared">
              <Button :class="[item, 'text-[#00F0FF]']" @click="emit('replay')">
                Shared cavern · depth {{ props.shared.depth }}
              </Button>
              <p class="pt-1 pb-2 text-xs text-white/40">The cave from the link you opened.</p>
            </li>
          </ul>
        </nav>
      </div>

      <Button
        v-if="props.fullscreen"
        class="mx-auto h-auto min-h-0 rounded-none border border-white/20 bg-transparent px-4 py-2 text-xs tracking-[0.25em] text-white/60 uppercase shadow-none hover:bg-white/10"
        @click="emit('fullscreen')"
      >
        Play fullscreen
      </Button>

      <Collapsible class="mx-auto w-full max-w-md text-xs">
        <CollapsibleTrigger
          class="mx-auto flex h-auto min-h-0 rounded-none border-0 bg-transparent px-3 py-1 tracking-[0.25em] text-white/50 uppercase shadow-none hover:bg-transparent hover:text-white"
        >
          Controls
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-white/60">
            <template v-for="[action, keys] in props.touch ? touchscreen : keyboard" :key="action">
              <dt class="tracking-widest text-white/40 uppercase">{{ action }}</dt>
              <dd>{{ keys }}</dd>
            </template>
          </dl>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  </section>
</template>
