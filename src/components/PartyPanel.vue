<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import { Field, FieldLabel } from '@ui-sdk/vue/field'
import { Input } from '@ui-sdk/vue/input'
import type { RoomState } from '@/game/use-party'

const props = defineProps<{
  state: RoomState
  room: string | undefined
  error: string | undefined
  code: string | undefined
}>()

const emit = defineEmits<{
  host: []
  join: [code: string]
  close: []
}>()

const shared = ref(false)

const link = computed(() =>
  props.room === undefined ? '' : `${location.origin}${location.pathname}?room=${props.room}`,
)

const share = async () => {
  const url = link.value
  const sharer: Partial<Navigator> = navigator
  if (sharer.share === undefined) {
    await navigator.clipboard.writeText(url)
  } else {
    try {
      await sharer.share({ title: 'Echolocation', text: 'Play a cavern with me', url })
    } catch {
      return
    }
  }
  shared.value = true
}

const submit = (event: SubmitEvent) => {
  const value = new FormData(event.currentTarget as HTMLFormElement).get('room')
  emit('join', typeof value === 'string' ? value : '')
}

const choice =
  'w-64 rounded-none border border-white/25 bg-transparent px-4 py-3 text-sm tracking-[0.25em] text-[#F5F5F5] uppercase shadow-none hover:border-white/60 hover:bg-white/5'
</script>

<template>
  <div
    class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 overflow-y-auto bg-[#050505]/95 px-6 py-10 text-center"
    role="dialog"
    aria-modal="true"
    aria-labelledby="party-title"
  >
    <h2 id="party-title" class="text-2xl tracking-[0.3em] uppercase">Play together</h2>

    <template v-if="props.state === 'hosting'">
      <p class="text-xs tracking-widest text-white/50 uppercase">Room code</p>
      <p class="text-4xl font-bold tracking-[0.4em] text-[#FFD166]" data-testid="room-code">
        {{ props.room }}
      </p>
      <Button :class="choice" @click="share">{{ shared ? 'Link copied' : 'Share link' }}</Button>
      <p class="text-sm text-white/60" role="status">Waiting for your partner…</p>
    </template>

    <template v-else-if="props.state === 'joining'">
      <p class="text-sm text-white/60" role="status">Joining room {{ props.room }}…</p>
    </template>

    <template v-else>
      <p class="max-w-sm text-sm text-white/60">
        Play one cavern together on two devices. One of you hosts, and the other joins with the
        code.
      </p>
      <Button :class="choice" @click="emit('host')">Host a game</Button>
      <form class="flex flex-col items-center gap-3" @submit.prevent="submit">
        <Field name="room" class="flex flex-col items-center gap-2">
          <FieldLabel class="text-xs tracking-widest text-white/50 uppercase">Room code</FieldLabel>
          <Input
            :default-value="props.code ?? ''"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="5"
            class="w-40 rounded-none border border-white/25 bg-transparent px-3 py-2 text-center text-xl tracking-[0.4em] text-[#F5F5F5] uppercase"
          />
        </Field>
        <Button type="submit" :class="choice">Join</Button>
      </form>
    </template>

    <p v-if="props.error" class="max-w-sm text-sm text-[#FF2A4B]" role="alert">
      {{ props.error }}
    </p>

    <Button
      class="rounded-none border-0 bg-transparent px-3 py-1 text-xs tracking-[0.25em] text-white/50 uppercase shadow-none hover:bg-transparent hover:text-white"
      @click="emit('close')"
    >
      Back
    </Button>
  </div>
</template>
