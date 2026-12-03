<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed } from 'vue'
import type { CarePlanItem, JourneyResponse } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import CarePlanStatusBadge from '@/components/shared/CarePlanStatusBadge.vue'
import DomainTag from '@/components/shared/DomainTag.vue'
import { currentGoals } from '@/lib/carePlan'
import { formatDate, formatDaysLeft } from '@/lib/format'
import { daysBetween } from '@/lib/mdo'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: []; selectItem: [item: CarePlanItem] }>()

const goals = computed(() =>
  currentGoals(props.journey).map((item) => ({
    item,
    daysLeft: daysBetween(props.journey.referenceDate, item.evaluation.date),
  })),
)

const journeyStore = useJourneyStore()
</script>

<template>
  <DashboardTile :title="`Zorgplan · ${goals.length} lopende doelen`" @open="emit('open')">
    <ul class="goals">
      <li v-for="{ item, daysLeft } in goals" :key="item.id">
        <button type="button" @click="emit('selectItem', item)">
          <span class="tags">
            <DomainTag :domain="item.domain" />
            <CarePlanStatusBadge :status="item.status" />
          </span>
          <span class="problem">{{ item.problem }}</span>
          <span class="goal">{{ item.goal }}</span>
          <span class="meta">
            {{ item.owner }} · evalueren {{ formatDate(item.evaluation.date) }}
            <strong :class="{ soon: daysLeft <= 7 }">({{ formatDaysLeft(daysLeft) }})</strong>
          </span>
        </button>
      </li>
    </ul>
    <MissingData
      v-if="!journey.carePlan.items.length"
      :status="journeyStore.fieldStatus('carePlan.items')"
      label="Zorgplandoelen"
    />
  </DashboardTile>
</template>

<style scoped>
.goals {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--space-3);
}

button {
  display: grid;
  gap: 4px;
  align-content: start;
  width: 100%;
  height: 100%;
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-surface-muted);
  text-align: left;
  cursor: pointer;
}

button:hover {
  border-color: var(--color-accent);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.problem {
  font-weight: 600;
}

.goal {
  font-size: 0.875rem;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.meta {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.soon {
  color: var(--color-now);
}
</style>
