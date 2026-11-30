<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import MainMenu from '@/components/MainMenu.vue'
import TouchControls from '@/components/TouchControls.vue'
import { useRoute, useRouter } from 'vue-router'
import type { TouchAction } from '@/game/input'
import { freshSeed, parseDepth, parseSeed } from '@/game/seed'
import { createSession, type Session, type SessionView } from '@/game/session'

const canvas = ref<HTMLCanvasElement | null>(null)
const session = shallowRef<Session>()
const view = ref<SessionView>()
const playing = ref(false)
const coarsePointer = ref(false)
const route = useRoute()
const router = useRouter()

const showHint = computed(() => view.value?.status === 'playing')
const escaped = computed(() => view.value?.status === 'won')

const stageLabel = (index: number) => `Stage ${String(index + 1).padStart(2, '0')}`

const title = computed(() => {
  const current = view.value
  if (current === undefined) return ''
  if (current.mode !== 'stages') return current.name
  return `${stageLabel(current.stage)} · ${current.name}`
})

const start = (index: number) => {
  playing.value = true
  session.value?.start(index)
}

const shared = computed(() => {
  const seed = parseSeed(route.query['seed'])
  const depth = parseDepth(route.query['depth'])
  return seed === undefined || depth === undefined ? undefined : { seed, depth }
})

const playCavern = (seed: number, depth: number) => {
  playing.value = true
  session.value?.explore(seed, depth)
  void router.replace({ query: { seed: String(seed), depth: String(depth) } })
}

const explore = () => {
  const seed = freshSeed()
  playCavern(seed, 1 + (seed % 6))
}

const playShared = () => {
  if (shared.value) playCavern(shared.value.seed, shared.value.depth)
}

const descend = () => {
  const seed = parseSeed(route.query['seed']) ?? freshSeed()
  playing.value = true
  session.value?.descend(seed)
  void router.replace({ query: { seed: String(seed) } })
}

const steer = (x: number, y: number) => {
  if (session.value) Object.assign(session.value.touch, { x, y })
}

const press = (action: TouchAction, down: boolean) => {
  if (session.value) session.value.touch[action] = down
}

onMounted(() => {
  coarsePointer.value = matchMedia('(pointer: coarse)').matches
  if (canvas.value === null) return
  session.value = createSession(canvas.value, (next) => {
    view.value = next
  })
})

onBeforeUnmount(() => {
  session.value?.dispose()
})
</script>

<template>
  <main class="fixed inset-0 overflow-hidden bg-[#050505] text-[#F5F5F5]">
    <canvas ref="canvas" class="block size-full" aria-label="Cavern" />

    <div
      v-if="playing && view"
      class="pointer-events-none absolute top-0 left-0 flex flex-col gap-1 p-4 text-xs tracking-widest uppercase"
    >
      <span>{{ title }}</span>
      <span v-if="view.mode !== 'stages'" class="text-white/50">Seed {{ view.seed }}</span>
      <span class="text-white/50">Deaths {{ view.deaths }}</span>
      <span v-if="view.violations > 0" class="text-[#FF2A4B]">
        Contract violations {{ view.violations }}
      </span>
      <span v-if="view.status === 'dead'" class="mt-3 text-[#FF2A4B]">The dark takes you</span>
      <span v-if="view.status === 'escaped'" class="mt-3 text-[#FFD166]">Threshold reached</span>
      <span v-if="showHint" :key="view.name" class="hint mt-3 text-[#FFD166] normal-case">{{
        view.hint
      }}</span>
    </div>

    <MainMenu
      v-if="!playing || escaped"
      :escaped="escaped"
      :shared="shared"
      :touch="coarsePointer"
      @start="start"
      @descend="descend"
      @explore="explore"
      @replay="playShared"
    />

    <TouchControls v-if="playing && coarsePointer" @steer="steer" @press="press" />
  </main>
</template>

<style scoped>
.hint {
  animation: fade 6s forwards;
}

@keyframes fade {
  0%,
  70% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}
</style>
