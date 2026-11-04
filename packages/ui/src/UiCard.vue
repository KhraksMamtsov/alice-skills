<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <section class="ui-card">
    <h2 class="ui-card__title">
      {{ title }}
    </h2>
    <slot />
  </section>
</template>

<style scoped>
.ui-card {
  padding: 1.5rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
}

.ui-card__title {
  margin: 0 0 1rem;
  font-size: 1.25rem;
}
</style>
