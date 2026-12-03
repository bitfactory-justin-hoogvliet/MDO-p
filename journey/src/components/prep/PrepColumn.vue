<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import { useId } from 'vue'

defineProps<{
  title: string
  /** Short figure next to the title, e.g. "4/6". */
  count?: string
  /** Label of the button that opens the full details. */
  actionLabel?: string
}>()

const emit = defineEmits<{ open: [] }>()

const headingId = useId()
</script>

<template>
  <section v-reveal class="prep-column" :aria-labelledby="headingId">
    <h3 :id="headingId">
      {{ title }}
      <span v-if="count" class="count">{{ count }}</span>
    </h3>
    <div class="body">
      <slot />
    </div>
    <button v-if="actionLabel" type="button" class="action" @click="emit('open')">
      {{ actionLabel }} →
    </button>
  </section>
</template>

<style scoped>
.prep-column {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  background: var(--color-surface);
  border-radius: var(--radius);
}

h3 {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.count {
  font-size: 0.75rem;
  letter-spacing: 0;
  color: var(--color-text);
}

.body {
  flex: 1;
  min-width: 0;
}

.action {
  align-self: flex-start;
  border: 0;
  background: transparent;
  padding: 2px 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-accent);
  cursor: pointer;
}

.action:hover {
  text-decoration: underline;
}
</style>
