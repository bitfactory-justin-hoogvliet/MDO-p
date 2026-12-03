<script setup lang="ts">
import type { FieldStatus } from '@/api/types'
import { FIELD_STATUS_EXPLANATIONS, FIELD_STATUS_LABELS } from '@/lib/availability'

/**
 * Marks data that is missing: "Niet gevuld" (in the answer, but empty) or "Niet opgehaald"
 * (not in the answer at all). Renders nothing when the data is filled.
 */
defineProps<{
  status: FieldStatus
  /** What is missing, e.g. "Zorgplandoelen". */
  label?: string
}>()
</script>

<template>
  <span
    v-if="status !== 'gevuld'"
    class="missing-data"
    :class="status"
    :title="FIELD_STATUS_EXPLANATIONS[status]"
  >
    <template v-if="label">{{ label }}: </template>{{ FIELD_STATUS_LABELS[status].toLowerCase() }}
  </span>
</template>

<style scoped>
.missing-data {
  display: inline-block;
  font-size: 0.8125rem;
  font-style: italic;
  color: var(--color-text-muted);
  background: var(--color-surface-muted);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-sm);
  padding: 1px 8px;
}

.missing-data.niet-opgehaald {
  color: var(--color-proposal);
  border-color: color-mix(in srgb, var(--color-proposal) 40%, transparent);
  background: var(--color-proposal-soft);
}
</style>
