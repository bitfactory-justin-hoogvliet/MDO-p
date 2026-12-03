<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import { computed, ref, watch } from 'vue'
import type { Domain, JourneyResponse } from '@/api/types'
import FilterBar from '@/components/shared/FilterBar.vue'
import MeasurementChart from '@/components/shared/MeasurementChart.vue'
import TimelineLegend from '@/components/timeline/TimelineLegend.vue'
import TimelineTrack from '@/components/timeline/TimelineTrack.vue'
import TimelineZoom from '@/components/timeline/TimelineZoom.vue'
import { sortCarePlan } from '@/lib/carePlan'
import {
  filterEvents,
  phaseStatus,
  sortByDate,
  usedDomains,
  visibleMeasurements,
} from '@/lib/derive'
import { normalizeDate } from '@/lib/format'
import { ZOOM_LEVELS, type ZoomLevel } from '@/lib/timeline'
import { useDetailStore } from '@/stores/detail'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()
const detail = useDetailStore()

// View-local state: filters and zoom. The open detail lives in the global detail store.
const domains = ref<Domain[]>([])
const hideFuture = ref(false)
const zoom = ref<ZoomLevel>('normaal')

const availableDomains = computed(() => usedDomains(props.journey))
const phases = computed(() =>
  hideFuture.value
    ? props.journey.phases.filter((p) => phaseStatus(p, props.journey.referenceDate) !== 'verwacht')
    : props.journey.phases,
)
const events = computed(() =>
  sortByDate(
    filterEvents(props.journey.events, { domains: domains.value, hideFuture: hideFuture.value }),
  ),
)
/** Care-plan goals, filtered like the events: by domain, and future evaluations when hidden. */
const carePlanItems = computed(() => {
  const ref = normalizeDate(props.journey.referenceDate)
  return sortCarePlan(props.journey.carePlan.items).filter(
    (i) =>
      (domains.value.length === 0 || domains.value.includes(i.domain)) &&
      (!hideFuture.value || normalizeDate(i.evaluation.date) <= ref),
  )
})
const measurements = computed(() => visibleMeasurements(props.journey, settings.isFamily))

// Close the panel when what it shows is filtered away.
watch([events, carePlanItems], ([eventList, items]) => {
  const d = detail.current
  if (d?.kind === 'event' && !eventList.includes(d.event)) detail.close()
  if (d?.kind === 'carePlanItem' && !items.includes(d.item)) detail.close()
})
</script>

<template>
  <div class="timeline-view">
    <header class="intro">
      <h2>Tijdlijn</h2>
      <p>
        Alle gebeurtenissen, fasen en momenten om het zorgplan te bespreken op één tijdas. Klik op
        een onderdeel voor de details; scroll horizontaal om terug of vooruit te kijken.
      </p>
    </header>

    <div class="toolbar">
      <FilterBar
        v-model:domains="domains"
        v-model:hide-future="hideFuture"
        :available="availableDomains"
      />
      <TimelineZoom v-model="zoom" />
    </div>

    <TimelineTrack
      v-reveal
      :phases="phases"
      :events="events"
      :reference-date="journey.referenceDate"
      :px-per-month="ZOOM_LEVELS[zoom].pxPerMonth"
      :active-domains="domains"
      :care-plan-items="carePlanItems"
    />
    <p v-if="events.length === 0" class="empty">Geen gebeurtenissen voor deze filters.</p>

    <TimelineLegend />

    <section v-if="measurements.length" v-reveal class="numbers">
      <h3>Verloop in cijfers</h3>
      <div class="charts">
        <MeasurementChart
          v-for="measurement in measurements"
          :key="measurement.id"
          :measurement="measurement"
          :reference-date="journey.referenceDate"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.timeline-view {
  display: grid;
  gap: var(--space-4);
}

.intro h2 {
  font-family: var(--font-serif);
  font-size: 1.75rem;
  font-weight: 500;
}

.intro p {
  margin: var(--space-1) 0 0;
  color: var(--color-text-muted);
  max-width: 70ch;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.toolbar > :first-child {
  flex: 1 1 520px;
}

.empty {
  margin: 0;
  color: var(--color-text-muted);
}

.numbers h3 {
  font-size: 1.125rem;
  margin: var(--space-4) 0 var(--space-3);
}

.charts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--space-3);
}
</style>
