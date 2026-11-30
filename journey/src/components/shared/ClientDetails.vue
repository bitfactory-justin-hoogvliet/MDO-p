<script setup lang="ts">
import type { JourneyResponse } from '@/api/types'
import { age, formatDate, formatDuration } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()
</script>

<template>
  <dl class="client-details">
    <div>
      <dt>Geboren</dt>
      <dd>
        {{ formatDate(journey.client.birthDate) }} ({{
          age(journey.client.birthDate, journey.referenceDate)
        }}
        jaar)
      </dd>
    </div>
    <div>
      <dt>Woont op</dt>
      <dd>{{ journey.client.ward }}</dd>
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
        <dd>{{ journey.client.diagnoses.join(', ') }}</dd>
      </div>
      <div>
        <dt>Dossiernummer</dt>
        <dd>{{ journey.client.recordNumber }}</dd>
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
