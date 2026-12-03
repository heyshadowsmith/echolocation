<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import { Field, FieldLabel } from '@ui-sdk/vue/field'
import { Input } from '@ui-sdk/vue/input'
import type { RoomState } from '@/game/use-party'

const props = defineProps<{
  state: RoomState
  room: string | undefined
  error: string | undefined
  code: string | undefined
  name: string
}>()

const emit = defineEmits<{
  host: [name: string]
  join: [code: string, name: string]
  close: []
}>()

const field = (form: HTMLFormElement, key: string): string => {
  const value = new FormData(form).get(key)
  return typeof value === 'string' ? value : ''
}

const form = ref<HTMLFormElement | null>(null)

const host = () => {
  if (form.value !== null) emit('host', field(form.value, 'player'))
}

const submit = () => {
  if (form.value !== null) emit('join', field(form.value, 'room'), field(form.value, 'player'))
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

    <template v-if="props.state === 'joining'">
      <p class="text-sm text-white/60" role="status">Joining room {{ props.room }}…</p>
    </template>

    <form v-else ref="form" class="flex flex-col items-center gap-4" @submit.prevent="submit">
      <p class="max-w-sm text-sm text-white/60">
        Play one cavern together on up to four devices. One of you hosts and starts to play at once.
        The others join with the code.
      </p>
      <Field name="player" class="flex flex-col items-center gap-2">
        <FieldLabel class="text-xs tracking-widest text-white/50 uppercase">Your name</FieldLabel>
        <Input
          :default-value="props.name"
          autocomplete="nickname"
          spellcheck="false"
          maxlength="12"
          class="w-64 rounded-none border border-white/25 bg-transparent px-3 py-2 text-center text-lg text-[#F5F5F5]"
        />
      </Field>
      <Button v-if="props.code === undefined" type="button" :class="choice" @click="host">
        Host a game
      </Button>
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
