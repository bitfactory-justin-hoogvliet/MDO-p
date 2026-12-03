<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import type { JourneyResponse } from '@/api/types'
import { age, formatDate, formatDuration } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()

const journeyStore = useJourneyStore()
</script>

<template>
  <dl class="client-details">
    <div>
      <dt>Geboren</dt>
      <dd v-if="journey.client.birthDate">
        {{ formatDate(journey.client.birthDate) }} ({{
          age(journey.client.birthDate, journey.referenceDate)
        }}
        jaar)
      </dd>
      <dd v-else><MissingData :status="journeyStore.fieldStatus('client.birthDate')" /></dd>
    </div>
    <div>
      <dt>Woont op</dt>
      <dd v-if="journey.client.ward">{{ journey.client.ward }}</dd>
      <dd v-else><MissingData :status="journeyStore.fieldStatus('client.ward')" /></dd>
    </div>
    <div>
      <dt>Opgenomen</dt>
      <dd>
        {{ formatDate(journey.admissionDate) }}, nu
        {{ formatDuration(journey.admissionDate, journey.referenceDate) }}
      </dd>
    </div>
    <template v-if="!settings.isFamily">
      <div>
        <dt>Diagnoses</dt>
        <dd v-if="journey.client.diagnoses.length">{{ journey.client.diagnoses.join(', ') }}</dd>
        <dd v-else><MissingData :status="journeyStore.fieldStatus('client.diagnoses')" /></dd>
      </div>
      <div>
        <dt>Dossiernummer</dt>
        <dd v-if="journey.client.recordNumber">{{ journey.client.recordNumber }}</dd>
        <dd v-else><MissingData :status="journeyStore.fieldStatus('client.recordNumber')" /></dd>
      </div>
    </template>
    <div>
      <dt>{{ settings.wording.referenceDate }}</dt>
      <dd>{{ formatDate(journey.referenceDate) }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.client-details {
  margin: 0;
  display: grid;
  gap: var(--space-3);
}

dt {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

dd {
  margin: 2px 0 0;
}
</style>
