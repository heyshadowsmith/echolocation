import { ref, watch, type Ref } from 'vue'
import type { PartyRoom } from './use-party'

export interface Card {
  name: string
  key: number
}

export const useCards = (
  playing: Ref<boolean>,
  level: () => string | undefined,
  party: Pick<PartyRoom, 'partner' | 'error'>,
): Ref<Card | undefined> => {
  const card = ref<Card>()
  const show = (name: string) => {
    card.value = { name, key: (card.value?.key ?? 0) + 1 }
  }
  watch(party.partner, (state) => {
    if (state === 'lost' && playing.value) show('Your partner is lost in the dark')
  })
  watch(party.error, (error) => {
    if (error !== undefined && playing.value) show(error)
  })
  watch(
    () => (playing.value ? level() : undefined),
    (name, before) => {
      if (name !== undefined && name !== before) show(name)
    },
  )
  return card
}
