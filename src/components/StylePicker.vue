<script setup lang="ts">
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { styles, type StyleName } from '@/game/styles'

const props = defineProps<{ modelValue: StyleName }>()
const emit = defineEmits<{ 'update:modelValue': [name: StyleName] }>()

const choose = (value: unknown) => {
  const found = styles.find((style) => style.name === value)
  if (found) emit('update:modelValue', found.name)
}
</script>

<template>
  <SegmentedControl
    aria-label="Art style"
    :model-value="props.modelValue"
    class="flex flex-wrap justify-center gap-1 text-xs tracking-widest uppercase"
    @value-change="choose"
  >
    <SegmentedControlIndicator />
    <SegmentedControlItem
      v-for="style in styles"
      :key="style.name"
      :value="style.name"
      class="border border-white/30 px-3 py-1 text-white/70 data-[selected]:border-[#FFD166] data-[selected]:text-[#FFD166]"
    >
      {{ style.label }}
    </SegmentedControlItem>
  </SegmentedControl>
</template>
