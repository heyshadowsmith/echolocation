<script setup lang="ts">
import { Button } from '@ui-sdk/vue/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'
import ControlList from './ControlList.vue'

const props = defineProps<{
  escaped: boolean
  touch: boolean
  fullscreen: boolean
}>()

const emit = defineEmits<{
  tutorial: []
  descend: []
  explore: []
  together: []
  fullscreen: []
}>()

const item =
  'flex h-auto min-h-0 w-full items-baseline justify-start gap-4 rounded-none border-0 border-b border-white/10 bg-transparent px-0 py-3 text-left text-sm leading-normal tracking-widest text-[#F5F5F5] uppercase shadow-none transition-colors hover:border-white/40 hover:bg-transparent hover:text-white focus-visible:border-white/60'
</script>

<template>
  <section class="absolute inset-0 overflow-y-auto bg-[#050505]/75">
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

      <div class="mx-auto grid w-full max-w-md gap-10">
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
              <p class="pt-1 pb-2 text-xs text-white/40">A new cave each time.</p>
            </li>
            <li>
              <Button :class="[item, 'text-[#BFE3FF]']" @click="emit('together')">
                Play together
              </Button>
              <p class="pt-1 pb-2 text-xs text-white/40">One cavern, up to four devices.</p>
            </li>
            <li>
              <Button :class="[item, 'text-[#00F0FF]']" @click="emit('tutorial')">
                Tutorial
              </Button>
              <p class="pt-1 pb-2 text-xs text-white/40">
                A short cave that shows each move, one at a time.
              </p>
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
          class="mx-auto flex h-auto min-h-0 rounded-none border border-white/20 bg-transparent px-4 py-2 tracking-[0.25em] text-white/70 uppercase shadow-none hover:bg-white/10 hover:text-white"
        >
          How to play
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <ControlList class="mt-4" :touch="props.touch" />
        </CollapsiblePanel>
      </Collapsible>
    </div>
  </section>
</template>
