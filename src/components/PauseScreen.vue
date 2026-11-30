<script setup lang="ts">
import { Button } from '@ui-sdk/vue/button'

const emit = defineEmits<{ resume: []; menu: [] }>()

const choice =
  'h-auto min-h-0 w-56 rounded-none border border-white/30 bg-transparent px-6 py-3 text-sm tracking-[0.25em] text-[#F5F5F5] uppercase shadow-none hover:bg-white/10'
</script>

<template>
  <section
    class="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#050505]/90"
    aria-label="Paused"
  >
    <h2 class="text-2xl tracking-[0.3em] uppercase">Paused</h2>
    <Button :class="choice" @click="emit('resume')">Resume</Button>
    <Button :class="[choice, 'border-white/15 text-white/60']" @click="emit('menu')">Menu</Button>
  </section>
</template>
