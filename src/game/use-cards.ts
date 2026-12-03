import { ref, watch, type Ref } from 'vue'
import type { PartyRoom } from './use-party'

export interface Card {
  name: string
  key: number
}

export const useCards = (
  playing: Ref<boolean>,
  level: () => string | undefined,
  party: Pick<PartyRoom, 'members' | 'error'>,
): Ref<Card | undefined> => {
  const card = ref<Card>()
  const show = (name: string) => {
    card.value = { name, key: (card.value?.key ?? 0) + 1 }
  }
  watch(party.members, (members, before) => {
    if (!playing.value || members.length === 0) return
    for (const member of members) {
      const was = before.find((item) => item.seat === member.seat)?.state
      if (member.state === 'lost' && was !== 'lost')
        show(`${member.name ?? 'A partner'} is lost in the dark`)
    }
    for (const member of before) {
      const gone = members.every((item) => item.seat !== member.seat)
      if (gone) show(`${member.name ?? 'A partner'} left the room`)
    }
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
