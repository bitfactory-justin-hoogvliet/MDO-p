<script setup lang="ts">
import type { Domain } from '@/api/types'
import { DOMAIN_LABELS } from '@/lib/labels'

defineProps<{ available: Domain[] }>()

const domains = defineModel<Domain[]>('domains', { required: true })
const hideFuture = defineModel<boolean>('hideFuture', { required: true })

function toggle(domain: Domain): void {
  domains.value = domains.value.includes(domain)
    ? domains.value.filter((d) => d !== domain)
    : [...domains.value, domain]
}
</script>

<template>
  <div class="filter-bar">
    <div class="domains" role="group" aria-label="Filter op onderwerp">
      <button
        type="button"
        class="chip all"
        :aria-pressed="domains.length === 0"
        @click="domains = []"
      >
        Alle onderwerpen
      </button>
      <button
        v-for="domain in available"
        :key="domain"
        type="button"
        class="chip"
        :style="{ '--domain-color': DOMAIN_LABELS[domain].color }"
        :aria-pressed="domains.includes(domain)"
        @click="toggle(domain)"
      >
        {{ DOMAIN_LABELS[domain].label }}
      </button>
    </div>
    <label class="future">
      <input v-model="hideFuture" type="checkbox" />
      Verwachte toekomst verbergen
    </label>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.domains {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.chip {
  --domain-color: var(--color-text-muted);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  cursor: pointer;
}

.chip:hover {
  border-color: var(--domain-color);
}

.chip[aria-pressed='true'] {
  background: var(--domain-color);
  border-color: var(--domain-color);
  color: #fff;
}

.chip.all[aria-pressed='true'] {
  background: var(--color-text);
  border-color: var(--color-text);
}

.future {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.875rem;
  color: var(--color-text-muted);
  cursor: pointer;
}
</style>
