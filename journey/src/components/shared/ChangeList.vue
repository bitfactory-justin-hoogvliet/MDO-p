<script setup lang="ts">
import ChangeArrow from '@/components/shared/ChangeArrow.vue'
import DomainTag from '@/components/shared/DomainTag.vue'
import type { DomainChange } from '@/lib/derive'
import { formatDate } from '@/lib/format'

defineProps<{ changes: DomainChange[] }>()
</script>

<template>
  <ul class="change-list">
    <li v-for="change in changes" :key="change.domain" class="change">
      <DomainTag :domain="change.domain" />
      <p class="summary">
        <ChangeArrow :from="change.from" :to="change.to" />
      </p>
      <details v-if="change.steps.length > 1" class="steps">
        <summary>
          {{ change.steps.length }} stappen, {{ formatDate(change.firstDate) }} –
          {{ formatDate(change.lastDate) }}
        </summary>
        <ol>
          <li v-for="step in change.steps" :key="step.eventId + step.to">
            <time>{{ formatDate(step.date) }}</time>
            <ChangeArrow :from="step.from" :to="step.to" />
          </li>
        </ol>
      </details>
      <p v-else class="when">{{ formatDate(change.firstDate) }}</p>
    </li>
  </ul>
</template>

<style scoped>
.change-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-3);
}

.change {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: var(--space-3) var(--space-4);
}

.summary {
  margin: var(--space-2) 0 var(--space-1);
}

.when,
.steps summary {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  margin: 0;
}

.steps summary {
  cursor: pointer;
}

.steps ol {
  margin: var(--space-2) 0 0;
  padding-left: var(--space-4);
  font-size: 0.875rem;
  display: grid;
  gap: var(--space-1);
}

.steps time {
  display: inline-block;
  min-width: 90px;
  color: var(--color-text-muted);
}
</style>
