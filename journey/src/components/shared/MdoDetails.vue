<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed } from 'vue'
import type { Mdo } from '@/api/types'
import LifeStoryProposal from '@/components/shared/LifeStoryProposal.vue'
import { formatDate } from '@/lib/format'
import { ACTION_STATUS_LABELS } from '@/lib/labels'
import { useSettingsStore } from '@/stores/settings'

const props = withDefaults(defineProps<{ mdo: Mdo; open?: boolean }>(), { open: false })

const settings = useSettingsStore()

const actionCount = computed(() => props.mdo.topics.reduce((n, t) => n + t.actions.length, 0))
const roles = computed(() =>
  props.mdo.participants
    .map((p) => p.role.toLowerCase())
    .filter(Boolean)
    .join(', '),
)

const journeyStore = useJourneyStore()
</script>

<template>
  <details class="mdo-details" :open="open">
    <summary>
      <span class="title">{{ settings.wording.mdoReport }}</span>
      <span class="counts">
        {{ mdo.topics.length }} onderwerpen · {{ actionCount }} acties
        <template v-if="mdo.lifeStoryProposals.length">
          · {{ mdo.lifeStoryProposals.length }} voorstellen levensverhaal
        </template>
      </span>
    </summary>

    <div class="body">
      <MissingData
        v-if="!mdo.participants.length"
        :status="journeyStore.valueStatus('events[].mdo.participants', mdo.participants)"
        label="Deelnemers"
      />
      <p v-else-if="settings.isFamily && roles" class="participants">Aanwezig: {{ roles }}.</p>
      <ul v-else class="participants list">
        <li v-for="p in mdo.participants" :key="p.name">
          <strong>{{ p.name }}</strong><template v-if="p.role"> · {{ p.role }}</template>
        </li>
      </ul>

      <MissingData
        v-if="!mdo.topics.length"
        :status="journeyStore.valueStatus('events[].mdo.topics', mdo.topics)"
        label="Onderwerpen"
      />
      <section v-for="topic in mdo.topics" :key="topic.title" class="topic">
        <header>
          <h4>{{ topic.title }}</h4>
          <span v-if="topic.transcriptRange && !settings.isFamily" class="transcript">
            Transcript {{ topic.transcriptRange }}
          </span>
        </header>
        <p v-if="topic.problem" class="problem">{{ topic.problem }}</p>

        <ul v-if="!settings.isFamily && topic.contributions.length" class="contributions">
          <li v-for="c in topic.contributions" :key="c.speaker + c.text">
            <strong>{{ c.speaker }}:</strong> {{ c.text }}
          </li>
        </ul>

        <p v-if="topic.decision" class="decision"><strong>Besluit:</strong> {{ topic.decision }}</p>

        <MissingData
          v-if="!topic.actions.length"
          :status="journeyStore.valueStatus('events[].mdo.topics[].actions', topic.actions)"
          label="Acties"
        />
        <ul v-else class="actions">
          <li v-for="a in topic.actions" :key="a.description" :class="a.status">
            <span class="action-text">
              <span v-if="a.status === 'afgerond'" class="check" aria-hidden="true">✓</span>
              {{ a.description }}
            </span>
            <span class="action-meta">
              <template v-if="a.owner">{{ a.owner }}</template>
              <template v-if="a.owner && a.deadline"> · </template>
              <template v-if="a.deadline">vóór {{ formatDate(a.deadline) }}</template>
              <template v-if="a.status === 'afgerond'">
                · {{ ACTION_STATUS_LABELS.afgerond.toLowerCase() }}
                <template v-if="a.completedOn">{{ formatDate(a.completedOn) }}</template>
              </template>
            </span>
          </li>
        </ul>

        <div v-if="!settings.isFamily && topic.snomed.length" class="snomed">
          <span class="snomed-label">SNOMED-suggesties</span>
          <span v-for="s in topic.snomed" :key="s.code" class="snomed-code">
            <code>{{ s.code }}</code> {{ s.term }}
          </span>
        </div>
      </section>

      <MissingData
        v-if="!mdo.lifeStoryProposals.length"
        :status="
          journeyStore.valueStatus('events[].mdo.lifeStoryProposals', mdo.lifeStoryProposals)
        "
        label="Voorstellen levensverhaal"
      />
      <section v-else class="proposals">
        <h4>Voorstellen voor het levensverhaal</h4>
        <p class="note">Nog niet verwerkt in het levensverhaal; ter bespreking met de familie.</p>
        <LifeStoryProposal
          v-for="proposal in mdo.lifeStoryProposals"
          :key="proposal.proposed"
          :proposal="proposal"
        />
      </section>
    </div>
  </details>
</template>

<style scoped>
.mdo-details {
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-surface-muted);
}

summary {
  cursor: pointer;
  padding: var(--space-3) var(--space-4);
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-3);
  list-style-position: outside;
}

.title {
  font-weight: 600;
  color: var(--color-accent);
}

.counts {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.body {
  padding: 0 var(--space-4) var(--space-4);
  display: grid;
  gap: var(--space-4);
}

.participants {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.participants.list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
}

.topic {
  border-top: 1px solid var(--color-border);
  padding-top: var(--space-3);
}

.topic header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
}

h4 {
  font-size: 1rem;
}

.transcript {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.problem,
.decision {
  margin: var(--space-2) 0 0;
}

.contributions {
  margin: var(--space-2) 0 0;
  padding-left: var(--space-4);
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.actions {
  list-style: none;
  margin: var(--space-2) 0 0;
  padding: 0;
  display: grid;
  gap: var(--space-1);
}

.actions li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--space-3);
  padding: var(--space-2) var(--space-3);
  background: var(--color-surface);
  border-radius: var(--radius-sm);
  border-left: 3px solid var(--color-accent);
  font-size: 0.875rem;
}

.action-meta {
  color: var(--color-text-muted);
}

.actions li.afgerond {
  border-left-color: var(--care-2);
}

.actions li.afgerond .action-text {
  color: var(--color-text-muted);
}

.check {
  color: #2a7a34;
  font-weight: 700;
}

.snomed {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-3);
  margin-top: var(--space-2);
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.snomed-label {
  font-weight: 600;
}

.proposals {
  display: grid;
  gap: var(--space-2);
}

.note {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}
</style>
