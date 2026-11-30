<script setup lang="ts">
import type { Domain } from '@/api/types'
import { DOMAIN_LABELS } from '@/lib/labels'

defineProps<{ domain: Domain }>()
</script>

<template>
  <span class="domain-tag" :style="{ '--domain-color': DOMAIN_LABELS[domain].color }">
    {{ DOMAIN_LABELS[domain].label }}
  </span>
</template>

<style scoped>
.domain-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 999px;
  color: var(--domain-color);
  background: color-mix(in srgb, var(--domain-color) 10%, white);
  white-space: nowrap;
}

.domain-tag::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--domain-color);
}
</style>
