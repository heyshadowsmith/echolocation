<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import TouchControls from '@/components/TouchControls.vue'
import { stages } from '@/core/stages'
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

    <section
      v-if="!playing || escaped"
      class="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#050505]/85 p-6 text-center"
    >
      <h1 class="text-4xl font-bold tracking-[0.3em] sm:text-6xl">ECHOLOCATION</h1>
      <p v-if="escaped" class="max-w-md text-[#FFD166]">
        You found the way out of the dark. Every sound you made, you survived.
      </p>
      <p v-else class="max-w-md text-white/60">
        The cavern is black. Sound is your only light, and the hunters listen too.
      </p>
      <ul class="grid gap-1 text-xs text-white/50">
        <li>Move: A / D or arrows · Jump: W or up</li>
        <li>Tap pulse: tap Space, E or click · Charged clap: hold, then release</li>
        <li>
          Pebble: hold F and aim with the arrows, or hold right-click and point · Release to throw
        </li>
      </ul>
      <div class="flex flex-wrap justify-center gap-3">
        <Button
          v-for="(stage, index) in stages"
          :key="stage.name"
          class="border border-white/40 bg-transparent px-4 py-2 text-xs tracking-widest text-[#F5F5F5] uppercase hover:bg-white/10"
          @click="start(index)"
        >
          {{ stageLabel(index) }} · {{ stage.name }}
        </Button>
      </div>
      <div class="flex flex-wrap justify-center gap-3">
        <Button
          class="border border-[#FFD166]/70 bg-transparent px-5 py-2 text-xs tracking-widest text-[#FFD166] uppercase hover:bg-[#FFD166]/10"
          @click="descend"
        >
          Endless descent
        </Button>
        <Button
          class="border border-white/40 bg-transparent px-5 py-2 text-xs tracking-widest text-[#F5F5F5] uppercase hover:bg-white/10"
          @click="explore"
        >
          Random cavern
        </Button>
        <Button
          v-if="shared"
          class="border border-[#00F0FF]/70 bg-transparent px-5 py-2 text-xs tracking-widest text-[#00F0FF] uppercase hover:bg-[#00F0FF]/10"
          @click="playShared"
        >
          Shared cavern · depth {{ shared.depth }}
        </Button>
      </div>
      <p class="max-w-md text-xs text-white/40">
        In the endless descent, each exit leads deeper. Copy the address to share a cavern.
      </p>
    </section>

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
