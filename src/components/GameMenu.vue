<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { copyRoomLink } from '@/game/share'
import { Button } from '@ui-sdk/vue/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'
import ControlList from './ControlList.vue'

const props = defineProps<{
  title: string
  deaths: number
  seed: number
  touch: boolean
  fullscreen: boolean
  party: string | undefined
  room: string | undefined
}>()

const emit = defineEmits<{ resume: []; restart: []; menu: []; fullscreen: [] }>()

const panel = ref<HTMLElement | null>(null)
const copied = ref(false)

const copy = async (room: string) => {
  copied.value = await copyRoomLink(room)
}

onMounted(() => {
  panel.value?.querySelector('button')?.focus()
})

const choice =
  'h-auto min-h-11 w-64 rounded-none border border-white/30 bg-transparent px-6 py-3 text-sm tracking-[0.25em] text-[#F5F5F5] uppercase shadow-none hover:bg-white/10 focus-visible:border-white'
const quiet = 'border-white/15 text-white/60'
</script>

<template>
  <section
    ref="panel"
    class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-[#050505]/95 px-6 py-10"
    role="dialog"
    aria-modal="true"
    aria-labelledby="game-menu-title"
  >
    <h2 id="game-menu-title" class="text-2xl tracking-[0.3em] uppercase">
      {{ props.party === undefined ? 'Paused' : 'Menu' }}
    </h2>
    <p class="mb-2 flex flex-col gap-1 text-center text-xs tracking-widest text-white/50 uppercase">
      <span>{{ props.title }}</span>
      <span>Deaths {{ props.deaths }} · Seed {{ props.seed }}</span>
      <span v-if="props.party !== undefined" class="text-[#BFE3FF]">{{ props.party }}</span>
    </p>
    <Button :class="choice" @click="emit('resume')">Resume</Button>
    <Button v-if="props.room !== undefined" :class="[choice, quiet]" @click="copy(props.room)">
      {{ copied ? 'Link copied' : 'Copy room link' }}
    </Button>
    <Button v-if="props.party === undefined" :class="[choice, quiet]" @click="emit('restart')">
      Restart
    </Button>
    <Button v-if="props.fullscreen" :class="[choice, quiet]" @click="emit('fullscreen')">
      Fullscreen
    </Button>
    <Collapsible class="flex w-64 flex-col items-center text-xs">
      <CollapsibleTrigger :class="[choice, quiet, 'justify-center']"
        >How to play</CollapsibleTrigger
      >
      <CollapsiblePanel>
        <ControlList class="mt-4" :touch="props.touch" />
      </CollapsiblePanel>
    </Collapsible>
    <Button :class="[choice, quiet]" @click="emit('menu')">Main menu</Button>
    <p v-if="!props.touch" class="mt-2 text-xs tracking-widest text-white/35 uppercase">
      Esc or P to resume
    </p>
  </section>
</template>
