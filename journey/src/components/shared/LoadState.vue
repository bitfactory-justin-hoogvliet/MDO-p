<script setup lang="ts">
import BrandLogo from '@/components/shared/BrandLogo.vue'
import type { LoadStatus } from '@/stores/journey'

/** The start screen (idle) and the error screen; loading has its own LoadingScreen. */
defineProps<{
  status: Exclude<LoadStatus, 'loading' | 'ready'>
  error: string | null
  details: string[]
}>()

const emit = defineEmits<{ load: [] }>()
</script>

<template>
  <div class="load-state">
    <div v-if="status === 'idle'" class="panel start">
      <BrandLogo :size="72" class="logo" />
      <p class="eyebrow">Patiëntjourney</p>
      <button type="button" class="primary" @click="emit('load')">Patiëntdata ophalen</button>
    </div>
    <div v-else-if="status === 'error'" class="panel" role="alert">
      <BrandLogo :size="48" class="logo" />
      <h1>De journey kan niet worden getoond</h1>
      <p>{{ error }}</p>
      <ul v-if="details.length" class="details">
        <li v-for="detail in details" :key="detail">{{ detail }}</li>
      </ul>
      <button type="button" class="primary" @click="emit('load')">Opnieuw proberen</button>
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

.logo {
  margin: 0 auto var(--space-3);
}

.eyebrow {
  margin: 0 0 var(--space-4);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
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

.primary {
  background: var(--color-accent);
  color: #fff;
  border: 0;
  border-radius: var(--radius-sm);
  padding: var(--space-2) var(--space-4);
  cursor: pointer;
}

.details + .primary,
p + .primary {
  margin-top: var(--space-4);
}
</style>
