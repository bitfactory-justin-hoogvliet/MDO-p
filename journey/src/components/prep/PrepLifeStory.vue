<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import PrepColumn from '@/components/prep/PrepColumn.vue'
import { latestMdoEvent } from '@/lib/derive'
import { PROPOSAL_LABELS } from '@/lib/labels'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: [] }>()

const proposals = computed(() => latestMdoEvent(props.journey)?.mdo?.lifeStoryProposals ?? [])

const journeyStore = useJourneyStore()
</script>

<template>
  <PrepColumn
    title="Levensverhaal"
    :count="proposals.length ? `${proposals.length} voorstellen` : undefined"
    :action-label="proposals.length ? 'Voorstellen bespreken' : 'Levensverhaal'"
    @open="emit('open')"
  >
    <MissingData
      v-if="!journey.lifeStory.length"
      :status="journeyStore.fieldStatus('lifeStory')"
      label="Levensverhaal"
    />
    <ul v-else class="story">
      <li v-for="entry in journey.lifeStory" :key="entry.id">{{ entry.text }}</li>
    </ul>

    <template v-if="proposals.length">
      <p class="label">Ter bespreking</p>
      <ul class="proposals">
        <li v-for="proposal in proposals" :key="proposal.proposed" :class="proposal.kind">
          <span class="kind">{{ PROPOSAL_LABELS[proposal.kind] }}</span>
          <span class="text">{{ proposal.proposed }}</span>
        </li>
      </ul>
    </template>
  </PrepColumn>
</template>

<style scoped>
ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
}

.story {
  gap: 2px;
  font-family: var(--font-serif);
  font-size: 0.9375rem;
}

.story li::before {
  content: '❦ ';
  color: var(--color-border);
}

.label {
  margin: var(--space-3) 0 var(--space-1);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-proposal);
}

.proposals {
  gap: var(--space-1);
}

.proposals li {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-2);
  align-items: baseline;
  padding: var(--space-1) var(--space-2);
  border-radius: 4px;
  background: var(--color-proposal-soft);
  font-size: 0.8125rem;
}

.kind {
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--color-proposal);
}

.tegenstrijdig .kind {
  color: var(--color-danger);
}

.text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
