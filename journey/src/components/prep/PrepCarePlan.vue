<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed } from 'vue'
import type { CarePlanItem, JourneyResponse } from '@/api/types'
import PrepColumn from '@/components/prep/PrepColumn.vue'
import CarePlanStatusBadge from '@/components/shared/CarePlanStatusBadge.vue'
import DomainTag from '@/components/shared/DomainTag.vue'
import { currentGoals, goalsToEvaluate } from '@/lib/carePlan'
import { formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  journey: JourneyResponse
  /** Goals with an evaluation on or before this date are shown (the next MDO). */
  until: string
}>()

const emit = defineEmits<{ open: []; selectItem: [item: CarePlanItem] }>()

const toEvaluate = computed(() => goalsToEvaluate(props.journey, props.until))
const current = computed(() => currentGoals(props.journey))

const settings = useSettingsStore()

const journeyStore = useJourneyStore()
</script>

<template>
  <PrepColumn
    :title="settings.wording.carePlanToEvaluate"
    :count="`${toEvaluate.length} van ${current.length} doelen`"
    action-label="Heel zorgplan"
    @open="emit('open')"
  >
    <ul v-if="toEvaluate.length" class="goals">
      <li v-for="item in toEvaluate" :key="item.id">
        <button type="button" class="goal-button" @click="emit('selectItem', item)">
          <span class="tags">
            <DomainTag :domain="item.domain" />
            <CarePlanStatusBadge :status="item.status" />
          </span>
          <span class="problem">{{ item.problem }}</span>
          <span class="goal">Doel: {{ item.goal }}</span>
          <span class="meta"
            >{{ settings.wording.evaluateOn }} {{ formatDate(item.evaluation.date) }} ·
            {{ item.owner }}</span
          >
        </button>
      </li>
    </ul>
    <MissingData
      v-else-if="!journey.carePlan.items.length"
      :status="journeyStore.fieldStatus('carePlan.items')"
      label="Zorgplandoelen"
    />
    <p v-else class="meta">{{ settings.wording.noGoalsToEvaluate }}</p>
  </PrepColumn>
</template>

<style scoped>
.goals {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-3);
}

.goal-button {
  display: grid;
  gap: 2px;
  width: 100%;
  padding: var(--space-1);
  margin: calc(var(--space-1) * -1);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.goal-button:hover {
  background: var(--color-surface-muted);
}

.goal-button:hover .problem {
  text-decoration: underline;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  margin-bottom: 2px;
}

p {
  margin: 0;
}

.problem,
.goal {
  font-size: 0.875rem;
}

.problem {
  font-weight: 600;
}

.goal {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.meta {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}
</style>
