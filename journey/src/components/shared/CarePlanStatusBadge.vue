<script setup lang="ts">
import type { CarePlanStatus } from '@/api/types'
import { CARE_PLAN_STATUS_LABELS } from '@/lib/labels'

defineProps<{ status: CarePlanStatus }>()
</script>

<template>
  <span class="status-badge" :class="status">{{ CARE_PLAN_STATUS_LABELS[status] }}</span>
</template>

<style scoped>
.status-badge {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  border-radius: 4px;
  padding: 2px 6px;
  white-space: nowrap;
}

.actief {
  background: var(--color-accent-soft);
  color: var(--color-accent);
}

.bijgesteld {
  background: var(--color-proposal-soft);
  color: var(--color-proposal);
}

.behaald {
  background: #e3f1e6;
  color: #2a7a34;
}
</style>
