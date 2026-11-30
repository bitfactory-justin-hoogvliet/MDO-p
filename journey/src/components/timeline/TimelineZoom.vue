<script setup lang="ts">
import { ZOOM_LEVELS, type ZoomLevel } from '@/lib/timeline'

const zoom = defineModel<ZoomLevel>({ required: true })

const LEVELS = Object.keys(ZOOM_LEVELS) as ZoomLevel[]
</script>

<template>
  <div class="timeline-zoom" role="group" aria-label="Zoom">
    <button
      v-for="level in LEVELS"
      :key="level"
      type="button"
      :aria-pressed="zoom === level"
      @click="zoom = level"
    >
      {{ ZOOM_LEVELS[level].label }}
    </button>
  </div>
</template>

<style scoped>
.timeline-zoom {
  display: inline-flex;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: 2px;
}

button {
  border: 0;
  background: transparent;
  border-radius: 4px;
  padding: 3px 10px;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  cursor: pointer;
}

button[aria-pressed='true'] {
  background: var(--color-accent-soft);
  color: var(--color-accent);
  font-weight: 600;
}
</style>
