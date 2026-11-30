<script setup lang="ts">
import type { LoadStatus } from '@/stores/journey'

defineProps<{
  status: LoadStatus
  error: string | null
  details: string[]
}>()

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="load-state">
    <div v-if="status === 'error'" class="panel" role="alert">
      <h1>De journey kan niet worden getoond</h1>
      <p>{{ error }}</p>
      <ul v-if="details.length" class="details">
        <li v-for="detail in details" :key="detail">{{ detail }}</li>
      </ul>
      <button type="button" class="retry" @click="emit('retry')">Opnieuw proberen</button>
    </div>
    <div v-else class="panel" aria-live="polite" aria-busy="true">
      <span class="spinner" aria-hidden="true" />
      <p>Journey wordt geladen…</p>
    </div>
  </div>
</template>

<style scoped>
.load-state {
  display: grid;
  place-items: center;
  min-height: 100vh;
  padding: var(--space-4);
}

.panel {
  max-width: 560px;
  width: 100%;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  padding: var(--space-6);
  text-align: center;
}

h1 {
  font-size: 1.25rem;
  margin-bottom: var(--space-3);
}

.details {
  text-align: left;
  font-size: 0.875rem;
  color: var(--color-text-muted);
  max-height: 200px;
  overflow: auto;
}

.retry {
  margin-top: var(--space-4);
  background: var(--color-accent);
  color: #fff;
  border: 0;
  border-radius: var(--radius-sm);
  padding: var(--space-2) var(--space-4);
  cursor: pointer;
}

.spinner {
  display: inline-block;
  width: 28px;
  height: 28px;
  border: 3px solid var(--color-accent-soft);
  border-top-color: var(--color-accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
