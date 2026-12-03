<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import { useId } from 'vue'

withDefaults(defineProps<{ title: string; detailable?: boolean }>(), { detailable: true })

const emit = defineEmits<{ open: [] }>()

const headingId = useId()
</script>

<template>
  <section v-reveal class="dashboard-tile" :aria-labelledby="headingId">
    <header>
      <h3 :id="headingId">{{ title }}</h3>
      <button
        v-if="detailable"
        type="button"
        class="more"
        :aria-label="`Details: ${title}`"
        @click="emit('open')"
      >
        Details →
      </button>
    </header>
    <div class="body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.dashboard-tile {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  padding: var(--space-4);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

h3 {
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.more {
  flex: none;
  border: 0;
  background: transparent;
  padding: 2px 4px;
  font-size: 0.8125rem;
  color: var(--color-accent);
  cursor: pointer;
  border-radius: 4px;
}

.more:hover {
  background: var(--color-accent-soft);
}

.body {
  flex: 1;
  min-width: 0;
}
</style>
