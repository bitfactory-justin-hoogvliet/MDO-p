<script setup lang="ts">
import type { LifeStoryProposal } from '@/api/types'
import { PROPOSAL_LABELS } from '@/lib/labels'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ proposal: LifeStoryProposal }>()

const settings = useSettingsStore()
</script>

<template>
  <div class="proposal" :class="proposal.kind">
    <span class="kind">{{ PROPOSAL_LABELS[proposal.kind] }}</span>
    <div class="text">
      <p v-if="proposal.current" class="current">
        <span class="visually-hidden">Huidige zin: </span>{{ proposal.current }}
      </p>
      <p class="proposed">
        <span class="visually-hidden">Voorgestelde zin: </span>{{ proposal.proposed }}
      </p>
      <p v-if="proposal.source && !settings.isFamily" class="source">
        Bron: transcript {{ proposal.source }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.proposal {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-3);
  align-items: start;
  padding: var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-proposal-soft);
}

.kind {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-proposal);
  border: 1px solid currentcolor;
  border-radius: 4px;
  padding: 2px 6px;
  margin-top: 2px;
}

.tegenstrijdig .kind {
  color: var(--color-danger);
}

p {
  margin: 0;
}

.current {
  color: var(--color-text-muted);
  text-decoration: line-through;
  margin-bottom: var(--space-1);
}

.proposed {
  font-weight: 500;
}

.source {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  margin-top: var(--space-1);
}
</style>
