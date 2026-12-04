import { ref, watch, type Ref } from 'vue'
import type { PartyRoom } from './use-party'
import type { SessionView } from './session-view'

export interface Card {
  name: string
  key: number
}

export const useCards = (
  playing: Ref<boolean>,
  view: () => SessionView | undefined,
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
    () => {
      const current = view()
      return playing.value && current
        ? { name: current.name, ...current.stones, flares: current.flares }
        : undefined
    },
    (now, before) => {
      if (now?.name === undefined || now.name !== before?.name) return
      if (now.flares > before.flares) show('A flare lights the cave')
      if (now.found <= before.found) return
      show(
        now.found === now.total
          ? 'Every echo stone found · the cave lights up'
          : `Echo stone found · ${String(now.found)} of ${String(now.total)}`,
      )
    },
  )
  watch(
    () => (playing.value ? view()?.name : undefined),
    (name, before) => {
      if (name !== undefined && name !== before) show(name)
    },
  )
  return card
}
