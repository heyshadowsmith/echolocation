<script setup lang="ts">
import type { SessionView } from '@/game/session-view'

const props = defineProps<{ view: SessionView; touch: boolean }>()
</script>

<template>
  <p
    v-if="props.view.hint && props.view.status === 'playing'"
    class="pointer-events-none absolute inset-x-4 top-[max(4rem,env(safe-area-inset-top))] mx-auto max-w-xl rounded border border-[#00F0FF]/30 bg-[#050505]/80 px-4 py-3 text-center text-sm text-[#BFE9FF]"
    role="status"
  >
    {{ props.touch ? props.view.hint.touch : props.view.hint.text }}
  </p>
  <p
    v-if="props.view.status === 'home'"
    class="pointer-events-none absolute inset-x-0 bottom-0 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-center text-xs tracking-[0.3em] text-[#FFD166] uppercase"
    role="status"
  >
    Waiting for the others at the threshold
  </p>
</template>
