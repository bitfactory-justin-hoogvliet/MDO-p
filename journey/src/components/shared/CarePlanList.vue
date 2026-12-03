<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import CarePlanItemCard from '@/components/shared/CarePlanItemCard.vue'
import { sortCarePlan } from '@/lib/carePlan'
import { formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const items = computed(() => sortCarePlan(props.journey.carePlan.items))
const current = computed(() => items.value.filter((i) => i.status !== 'behaald'))
const achieved = computed(() => items.value.filter((i) => i.status === 'behaald'))
const eventsById = computed(() => new Map(props.journey.events.map((e) => [e.id, e])))

const settings = useSettingsStore()

const journeyStore = useJourneyStore()
</script>

<template>
  <div class="care-plan-list">
    <p class="meta">
      {{ settings.wording.carePlanMeta }} · bijgewerkt
      <template v-if="journeyStore.fieldStatus('carePlan.updatedOn') === 'gevuld'">
        {{ formatDate(journey.carePlan.updatedOn) }}
      </template>
      <MissingData v-else :status="journeyStore.fieldStatus('carePlan.updatedOn')" />
      · {{ current.length }} lopende doelen
    </p>
    <MissingData
      v-if="!items.length"
      :status="journeyStore.fieldStatus('carePlan.items')"
      label="Zorgplandoelen"
    />

    <CarePlanItemCard
      v-for="item in current"
      :key="item.id"
      :item="item"
      :reference-date="journey.referenceDate"
      :origin-event="item.origin ? eventsById.get(item.origin.eventId) : undefined"
    />

    <details v-if="achieved.length" class="achieved">
      <summary>Behaalde doelen ({{ achieved.length }})</summary>
      <div class="achieved-list">
        <CarePlanItemCard
          v-for="item in achieved"
          :key="item.id"
          :item="item"
          :reference-date="journey.referenceDate"
          :origin-event="item.origin ? eventsById.get(item.origin.eventId) : undefined"
        />
      </div>
    </details>
  </div>
</template>

<style scoped>
.care-plan-list {
  display: grid;
  gap: var(--space-3);
}

.meta {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.achieved summary {
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.achieved-list {
  display: grid;
  gap: var(--space-3);
  margin-top: var(--space-3);
}
</style>
