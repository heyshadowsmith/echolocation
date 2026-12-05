<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <div
    class="toast pointer-events-none absolute inset-x-0 top-[max(30%,10rem)] flex justify-center px-6"
    aria-hidden="true"
  >
    <span
      class="rounded-full bg-[#050505]/80 px-4 py-2 text-center text-xs tracking-[0.25em] text-[#F5F5F5] uppercase sm:text-sm"
    >
      {{ text }}
    </span>
  </div>
</template>

<style scoped>
.toast {
  animation: toast 2.6s ease-in-out forwards;
}

@keyframes toast {
  0%,
  55% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .toast {
    animation-duration: 0.01s;
  }
}
</style>
