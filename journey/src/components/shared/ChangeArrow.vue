<script setup lang="ts">
defineProps<{ from: string; to: string }>()
</script>

<template>
  <span class="change-arrow">
    <span class="from">{{ from }}</span>
    <span class="arrow" aria-label="werd">→</span>
    <span class="to">{{ to }}</span>
  </span>
</template>

<style scoped>
.change-arrow {
  display: inline;
}

.from {
  color: var(--color-text-muted);
}

.arrow {
  margin: 0 6px;
  color: var(--color-text-muted);
}

.to {
  font-weight: 600;
}
</style>
