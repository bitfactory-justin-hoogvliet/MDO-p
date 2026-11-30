<script setup lang="ts">
import type { CareLevel } from '@/api/types'
import { CARE_LEVEL_LABELS } from '@/lib/labels'

defineProps<{ level: CareLevel }>()

const STEPS = [1, 2, 3, 4, 5] as const
</script>

<template>
  <span class="care-level" :aria-label="`Zorgniveau ${level} van 5: ${CARE_LEVEL_LABELS[level]}`">
    <span class="dots" aria-hidden="true">
      <span
        v-for="step in STEPS"
        :key="step"
        class="dot"
        :style="step <= level ? { background: `var(--care-${level})` } : undefined"
      />
    </span>
    <span class="label" aria-hidden="true">{{ CARE_LEVEL_LABELS[level] }} · {{ level }}/5</span>
  </span>
</template>

<style scoped>
.care-level {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.dots {
  display: inline-flex;
  gap: 3px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--color-border);
}
</style>
