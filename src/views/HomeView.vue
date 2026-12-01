<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import MainMenu from '@/components/MainMenu.vue'
import GameMenu from '@/components/GameMenu.vue'
import TouchControls from '@/components/TouchControls.vue'
import TouchDeck from '@/components/TouchDeck.vue'
import { useRoute, useRouter } from 'vue-router'
import { canFullscreen, goFullscreen, watchDevice, type Device } from '@/game/device'
import type { TouchAction } from '@/game/input'
import { freshSeed, parseDepth, parseSeed } from '@/game/seed'
import { createSession, type Session, type SessionView } from '@/game/session'

const canvas = ref<HTMLCanvasElement | null>(null)
const session = shallowRef<Session>()
const view = ref<SessionView>()
const playing = ref(false)
const device = ref<Device>({ touch: false, portrait: false })
const paused = ref(false)
const deck = computed(() => playing.value && device.value.touch && device.value.portrait)
const route = useRoute()
const router = useRouter()

const showHint = computed(() => view.value?.status === 'playing')

const keyboardBasics =
  'Tap Space to listen. Hold Space to clap. Press W to jump, and W again in the air to flap. Hold F to aim a pebble.'
const touchBasics =
  'Tap the sound pad to listen. Swipe up and hold to clap. Touch Jump, and touch it again in the air to flap. Pull back on the sound pad to aim a pebble.'

const firstSteps = computed(() => view.value?.depth === 1)

const hint = computed(() => {
  if (!firstSteps.value) return view.value?.hint ?? ''
  return device.value.touch ? touchBasics : keyboardBasics
})
const escaped = computed(() => view.value?.status === 'won')

const title = computed(() => view.value?.name ?? '')

const explore = () => {
  const seed = freshSeed()
  playing.value = true
  session.value?.explore(seed, 1 + (seed % 6))
}

const descend = () => {
  const seed = parseSeed(route.query['seed']) ?? freshSeed()
  const depth = parseDepth(route.query['depth']) ?? 1
  playing.value = true
  session.value?.descend(seed, depth)
}

const descentAddress = computed(() => {
  const current = view.value
  return playing.value && current?.mode === 'descent'
    ? { seed: String(current.seed), depth: String(current.depth) }
    : undefined
})

watch(
  () => JSON.stringify(descentAddress.value ?? null),
  () => {
    if (descentAddress.value) void router.replace({ query: descentAddress.value })
  },
)

const steer = (x: number, y: number) => {
  if (session.value) Object.assign(session.value.touch, { x, y })
}

const press = (action: TouchAction, down: boolean) => {
  if (session.value) session.value.touch[action] = down
}

const aim = (x: number, y: number) => {
  if (session.value) Object.assign(session.value.touch, { aimX: x, aimY: y })
}

const pause = () => {
  if (!playing.value || escaped.value) return
  paused.value = true
  session.value?.pause()
}

const resume = () => {
  paused.value = false
  session.value?.resume()
  menuButton.value?.focus()
}

const toMenu = () => {
  paused.value = false
  playing.value = false
}

const restart = () => {
  paused.value = false
  session.value?.restart()
  session.value?.resume()
}

const menuButton = ref<HTMLButtonElement | null>(null)

const pauseKey = (event: KeyboardEvent) => {
  if (event.code !== 'Escape' && event.code !== 'KeyP') return
  if (paused.value) resume()
  else pause()
}

const watching: { stop?: () => void } = {}

onMounted(() => {
  watching.stop = watchDevice((next) => {
    device.value = next
  }, pause)
  addEventListener('keydown', pauseKey)
  if (canvas.value === null) return
  session.value = createSession(canvas.value, (next) => {
    view.value = next
  })
})

onBeforeUnmount(() => {
  watching.stop?.()
  removeEventListener('keydown', pauseKey)
  session.value?.dispose()
})
</script>

<template>
  <main
    class="fixed inset-0 flex touch-none flex-col overflow-hidden bg-[#050505] text-[#F5F5F5] select-none"
  >
    <div class="relative min-h-0 flex-1">
      <canvas ref="canvas" class="block size-full" aria-label="Cavern" />

      <div
        v-if="playing && view"
        class="pointer-events-none absolute top-0 left-0 flex flex-col gap-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] text-xs tracking-widest uppercase"
      >
        <span>{{ title }}</span>
        <span class="text-white/50"> Deaths {{ view.deaths }} · Seed {{ view.seed }} </span>
        <span v-if="view.violations > 0" class="text-[#FF2A4B]">
          Contract violations {{ view.violations }}
        </span>
        <span v-if="view.status === 'dead'" class="mt-3 text-[#FF2A4B]">The dark takes you</span>
        <span v-if="view.status === 'escaped'" class="mt-3 text-[#FFD166]">Threshold reached</span>
        <span
          v-if="showHint"
          :key="view.name"
          class="hint mt-3 max-w-md text-[#FFD166] normal-case"
          :class="{ basics: firstSteps }"
          >{{ hint }}</span
        >
      </div>

      <button
        v-if="playing && !escaped && !paused"
        ref="menuButton"
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        class="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 flex min-h-11 min-w-11 items-center gap-2 rounded-full border border-white/25 bg-[#050505]/70 px-3 text-xs tracking-[0.25em] text-white/80 uppercase hover:border-white/60 hover:text-white focus-visible:border-white focus-visible:outline-none"
        @click="pause"
      >
        <svg viewBox="0 0 16 12" class="h-3 w-4" aria-hidden="true">
          <path
            d="M1 1h14M1 6h14M1 11h14"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
        <span class="max-sm:sr-only">Menu</span>
      </button>
    </div>

    <TouchDeck v-if="deck" class="h-[36%]" @steer="steer" @aim="aim" @press="press" />

    <TouchControls
      v-if="playing && device.touch && !device.portrait"
      @steer="steer"
      @press="press"
    />

    <MainMenu
      v-if="!playing || escaped"
      :escaped="escaped"
      :touch="device.touch"
      :fullscreen="device.touch && canFullscreen()"
      @descend="descend"
      @explore="explore"
      @fullscreen="goFullscreen"
    />

    <GameMenu
      v-if="paused"
      :title="title"
      :touch="device.touch"
      :fullscreen="device.touch && canFullscreen()"
      @resume="resume"
      @restart="restart"
      @menu="toMenu"
      @fullscreen="goFullscreen"
    />
  </main>
</template>

<style scoped>
.hint {
  animation: fade 6s forwards;
}

.basics {
  animation-duration: 12s;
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
