<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import type { JourneyResponse } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import { age, formatDate, formatDuration } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: [] }>()

const settings = useSettingsStore()

const journeyStore = useJourneyStore()
</script>

<template>
  <DashboardTile title="Cliënt" @open="emit('open')">
    <p class="name">
      <template v-if="journey.client.name">{{ journey.client.name }}</template>
      <MissingData v-else :status="journeyStore.fieldStatus('client.name')" label="Naam" />
    </p>
    <p v-if="journey.client.birthDate" class="line">
      {{ age(journey.client.birthDate, journey.referenceDate) }} jaar · geboren
      {{ formatDate(journey.client.birthDate) }}
    </p>
    <p v-else class="line">
      <MissingData :status="journeyStore.fieldStatus('client.birthDate')" label="Geboortedatum" />
    </p>
    <p v-if="journey.client.ward" class="line">{{ journey.client.ward }}</p>
    <p v-else class="line">
      <MissingData :status="journeyStore.fieldStatus('client.ward')" label="Afdeling" />
    </p>
    <p class="line muted">
      Woont er {{ formatDuration(journey.admissionDate, journey.referenceDate) }}, sinds
      {{ formatDate(journey.admissionDate) }}
    </p>
    <p v-if="!settings.isFamily && !journey.client.diagnoses.length" class="line">
      <MissingData :status="journeyStore.fieldStatus('client.diagnoses')" label="Diagnoses" />
    </p>
    <ul v-else-if="!settings.isFamily" class="diagnoses" aria-label="Diagnoses">
      <li v-for="diagnosis in journey.client.diagnoses" :key="diagnosis">{{ diagnosis }}</li>
    </ul>
    <p v-if="!settings.isFamily" class="record">
      Dossier
      <template v-if="journey.client.recordNumber">{{ journey.client.recordNumber }}</template>
      <MissingData v-else :status="journeyStore.fieldStatus('client.recordNumber')" />
    </p>
  </DashboardTile>
</template>

<style scoped>
p {
  margin: 0;
}

.name {
  font-family: var(--font-serif);
  font-size: 1.5rem;
  line-height: 1.2;
  margin-bottom: var(--space-2);
}

.line {
  font-size: 0.9375rem;
}

.muted,
.record {
  color: var(--color-text-muted);
}

.diagnoses {
  list-style: none;
  margin: var(--space-3) 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.diagnoses li {
  font-size: 0.75rem;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--color-accent-soft);
  color: var(--color-accent);
}

.record {
  margin-top: var(--space-2);
  font-size: 0.75rem;
}
</style>
