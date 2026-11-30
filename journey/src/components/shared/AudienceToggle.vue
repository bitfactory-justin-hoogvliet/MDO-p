<script setup lang="ts">
import { AUDIENCE_LABELS } from '@/lib/labels'
import { AUDIENCES, useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
</script>

<template>
  <div class="audience-toggle" role="group" aria-label="Weergave voor">
    <button
      v-for="audience in AUDIENCES"
      :key="audience"
      type="button"
      :aria-pressed="settings.audience === audience"
      :title="AUDIENCE_LABELS[audience].description"
      @click="settings.audience = audience"
    >
      {{ AUDIENCE_LABELS[audience].label }}
    </button>
  </div>
</template>

<style scoped>
.audience-toggle {
  display: inline-flex;
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  padding: 2px;
}

button {
  border: 0;
  background: transparent;
  border-radius: 999px;
  padding: var(--space-1) var(--space-3);
  font-size: 0.875rem;
  color: var(--color-text-muted);
  cursor: pointer;
}

button[aria-pressed='true'] {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow);
  font-weight: 600;
}
</style>
