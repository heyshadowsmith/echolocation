<script setup lang="ts">
import { ref } from 'vue'
import { copyRoomLink } from '@/game/share'

const props = defineProps<{ room: string }>()

const copied = ref(false)

const copy = async () => {
  copied.value = await copyRoomLink(props.room)
  setTimeout(() => {
    copied.value = false
  }, 2000)
}
</script>

<template>
  <button
    type="button"
    class="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-[#050505]/70 px-3 text-xs tracking-[0.25em] text-white/80 uppercase hover:border-white/60 hover:text-white focus-visible:border-white focus-visible:outline-none"
    :aria-label="copied ? `Room ${props.room}, link copied` : `Copy the link to room ${props.room}`"
    @click="copy"
  >
    <span class="tracking-[0.3em] text-[#FFD166]">{{ props.room }}</span>
    <span class="h-3 w-px bg-white/25" aria-hidden="true" />
    <svg v-if="!copied" viewBox="0 0 16 16" class="size-3.5" aria-hidden="true">
      <rect
        x="5"
        y="5"
        width="9"
        height="9"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
      />
      <path
        d="M11 3.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
      />
    </svg>
    <span>{{ copied ? 'Link copied' : 'Copy link' }}</span>
  </button>
</template>
