<script setup lang="ts">
withDefaults(
  defineProps<{
    disabled?: boolean
    type?: "button" | "submit"
  }>(),
  {
    type: "button"
  }
)
</script>

<template>
  <button
    class="ui-button"
    :type="type"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-button {
  padding: 0.5rem 1rem;
  border: 0;
  border-radius: 0.375rem;
  background: #2563eb;
  color: #fff;
  font: inherit;
  cursor: pointer;
}

.ui-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
