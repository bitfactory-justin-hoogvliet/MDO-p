<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import ActionsTile from '@/components/dashboard/ActionsTile.vue'
import CarePlanTile from '@/components/dashboard/CarePlanTile.vue'
import ClientTile from '@/components/dashboard/ClientTile.vue'
import CurrentPhaseTile from '@/components/dashboard/CurrentPhaseTile.vue'
import LatestChangesTile from '@/components/dashboard/LatestChangesTile.vue'
import LifeStoryTile from '@/components/dashboard/LifeStoryTile.vue'
import MdoTile from '@/components/dashboard/MdoTile.vue'
import MeasurementTile from '@/components/dashboard/MeasurementTile.vue'
import { visibleMeasurements } from '@/lib/derive'
import { useDetailStore } from '@/stores/detail'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()
const detail = useDetailStore()

const measurements = computed(() => visibleMeasurements(props.journey, settings.isFamily))

const journeyStore = useJourneyStore()
</script>

<template>
  <div class="dashboard">
    <ClientTile class="area-client" :journey="journey" @open="detail.open({ kind: 'client' })" />
    <CurrentPhaseTile
      class="area-phase"
      :journey="journey"
      @open="detail.open({ kind: 'phase', phase: $event })"
    />

    <CarePlanTile
      class="area-care-plan"
      :journey="journey"
      @open="detail.open({ kind: 'carePlan' })"
      @select-item="detail.open({ kind: 'carePlanItem', item: $event })"
    />

    <div class="area-measurements">
      <MissingData
        v-if="!measurements.length"
        :status="journeyStore.fieldStatus('measurements')"
        label="Metingen"
      />
      <MeasurementTile
        v-for="measurement in measurements"
        :key="measurement.id"
        :measurement="measurement"
        :reference-date="journey.referenceDate"
        @open="detail.open({ kind: 'measurement', measurement })"
      />
    </div>

    <LatestChangesTile
      class="area-changes"
      :journey="journey"
      @open="detail.open({ kind: 'changes' })"
      @select-event="detail.open({ kind: 'event', event: $event })"
    />
    <ActionsTile
      class="area-actions"
      :journey="journey"
      @open="detail.open({ kind: 'actions' })"
      @select-event="detail.open({ kind: 'event', event: $event })"
    />
    <MdoTile
      class="area-mdo"
      :journey="journey"
      @open="detail.open({ kind: 'event', event: $event })"
    />
    <LifeStoryTile
      class="area-story"
      :journey="journey"
      @open="detail.open({ kind: 'lifeStory' })"
    />
  </div>
</template>

<style scoped>
.dashboard {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-areas:
    'client client client client phase phase phase phase phase phase phase phase'
    'care-plan care-plan care-plan care-plan care-plan care-plan care-plan care-plan care-plan care-plan care-plan care-plan'
    'measurements measurements measurements measurements measurements measurements measurements measurements measurements measurements measurements measurements'
    'changes changes changes changes changes changes actions actions actions actions actions actions'
    'mdo mdo mdo mdo mdo mdo story story story story story story';
  gap: var(--space-4);
  align-items: stretch;
}

.area-client {
  grid-area: client;
}

.area-phase {
  grid-area: phase;
}

.area-care-plan {
  grid-area: care-plan;
}

.area-measurements {
  grid-area: measurements;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--space-4);
}

.area-changes {
  grid-area: changes;
}

.area-actions {
  grid-area: actions;
}

.area-mdo {
  grid-area: mdo;
}

.area-story {
  grid-area: story;
}

@media (width < 900px) {
  .dashboard {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'client'
      'phase'
      'care-plan'
      'measurements'
      'actions'
      'changes'
      'mdo'
      'story';
  }
}
</style>
