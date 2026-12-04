<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import MainMenu from '@/components/MainMenu.vue'
import GameMenu from '@/components/GameMenu.vue'
import TouchControls from '@/components/TouchControls.vue'
import TouchDeck from '@/components/TouchDeck.vue'
import PartyPanel from '@/components/PartyPanel.vue'
import RoomChip from '@/components/RoomChip.vue'
import PlayToast from '@/components/PlayToast.vue'
import PlayStatus from '@/components/PlayStatus.vue'
import { usePartyRoom } from '@/game/use-party'
import { useCards } from '@/game/use-cards'
import { useRoute, useRouter } from 'vue-router'
import { canFullscreen, goFullscreen, watchDevice, type Device } from '@/game/device'
import { isTyping, type TouchAction } from '@/game/input'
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

const escaped = computed(() => view.value?.status === 'won')

const partying = ref(false)
const party = usePartyRoom(session, () => {
  partying.value = false
  playing.value = true
})
const partnersHere = computed(
  () => party.members.value.filter((member) => !member.you && member.state === 'here').length,
)
const partyLine = computed(() =>
  party.state.value === 'playing'
    ? `Room ${party.room.value ?? ''} · ${partnersHere.value + 1} playing`
    : undefined,
)

const closeParty = () => {
  partying.value = false
  party.leave()
}

const title = computed(() => view.value?.name ?? '')

const card = useCards(playing, () => view.value, party)

const moments = {
  dead: { text: 'The dark takes you', color: 'text-[#FF2A4B]' },
  escaped: { text: 'Threshold reached', color: 'text-[#FFD166]' },
} as const

const stoneLine = computed(() => {
  const stones = view.value?.stones
  return stones && stones.total > 0 ? `Echo stones ${stones.found} / ${stones.total}` : undefined
})

const moment = computed(() => {
  const status = view.value?.status
  return status === 'dead' || status === 'escaped' ? moments[status] : undefined
})

const explore = () => {
  const seed = freshSeed()
  playing.value = true
  session.value?.explore(seed, 1 + (seed % 6))
}

const learn = () => {
  playing.value = true
  session.value?.learn()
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
  party.leave()
}

const restart = () => {
  paused.value = false
  session.value?.restart()
  session.value?.resume()
}

const menuButton = ref<HTMLButtonElement | null>(null)

const pauseKey = (event: KeyboardEvent) => {
  if (event.code !== 'Escape' && event.code !== 'KeyP') return
  if (event.code === 'KeyP' && isTyping(event)) return
  if (paused.value) resume()
  else pause()
}

const watching: { stop?: () => void } = {}

onMounted(() => {
  watching.stop = watchDevice((next) => {
    device.value = next
  }, pause)
  addEventListener('keydown', pauseKey)
  const invited = route.query['room']
  if (typeof invited === 'string') {
    partying.value = true
  }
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
        <span v-if="view.violations > 0" class="text-[#FF2A4B]">
          Contract violations {{ view.violations }}
        </span>
      </div>

      <PlayToast v-if="card && playing && card.small" :key="card.key" :text="card.name" />
      <div
        v-else-if="card && playing"
        :key="card.key"
        class="card pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-2xl tracking-[0.3em] text-[#F5F5F5] uppercase sm:text-4xl"
        aria-hidden="true"
      >
        <span>{{ card.name }}</span>
      </div>

      <div
        v-if="playing && moment"
        :key="moment.text"
        class="card moment pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-2xl tracking-[0.3em] uppercase sm:text-4xl"
        :class="moment.color"
        role="status"
      >
        <span>{{ moment.text }}</span>
      </div>

      <PlayStatus v-if="playing && view" :view="view" :touch="device.touch" />

      <button
        v-if="playing && view?.status === 'escaped' && !paused"
        type="button"
        class="onward absolute inset-0 flex flex-col items-center justify-end gap-3 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-xs tracking-[0.3em] text-white/70 uppercase focus-visible:outline-none"
        @click="session?.proceed()"
      >
        <span v-if="stoneLine" class="text-[#FFD166]">{{ stoneLine }}</span>
        <span>{{ device.touch ? 'Tap to continue' : 'Press Space to continue' }}</span>
      </button>

      <RoomChip
        v-if="playing && !paused && party.room.value && partnersHere === 0"
        :room="party.room.value"
      />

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
      @tutorial="learn"
      @together="partying = true"
      @fullscreen="goFullscreen"
    />

    <PartyPanel
      v-if="partying"
      :state="party.state.value"
      :room="party.room.value"
      :error="party.error.value"
      :code="typeof route.query['room'] === 'string' ? route.query['room'] : undefined"
      :name="party.name.value"
      @host="party.hostRoom"
      @join="party.joinRoom"
      @close="closeParty"
    />

    <GameMenu
      v-if="paused"
      :title="title"
      :deaths="view?.deaths ?? 0"
      :seed="view?.seed ?? 0"
      :touch="device.touch"
      :fullscreen="device.touch && canFullscreen()"
      :party="partyLine"
      :room="party.state.value === 'playing' ? party.room.value : undefined"
      @resume="resume"
      @restart="restart"
      @menu="toMenu"
      @fullscreen="goFullscreen"
    />
  </main>
</template>

<style scoped>
.card {
  animation: card 2.6s ease-in-out forwards;
  background: rgb(5 5 5 / 0.9);
}

.card > span {
  animation: card-text 2.6s ease-in-out forwards;
}

.moment,
.moment > span {
  animation-duration: 1.2s;
}

@keyframes card {
  0%,
  55% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

@keyframes card-text {
  0% {
    opacity: 0;
  }

  25%,
  100% {
    opacity: 1;
  }
}

.onward > span {
  opacity: 0;
  animation: onward 0.6s ease-out 2.5s forwards;
}

@keyframes onward {
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .card,
  .card > span {
    animation-duration: 0.01s;
  }
}
</style>
