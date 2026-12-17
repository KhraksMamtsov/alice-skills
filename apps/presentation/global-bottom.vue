<!-- Footer on every slide but the cover, in the effect.website mono style -->
<template>
  <footer
    v-if="$nav.currentLayout !== 'cover'"
    class="absolute bottom-5 left-18 right-18 flex justify-between font-mono text-xs uppercase tracking-widest"
    style="color: #71717a"
  >
    <span>// Effect workshop · alice-test-replicant</span>
    <span>{{ $nav.currentPage }} / {{ $nav.total }}</span>
  </footer>
</template>
