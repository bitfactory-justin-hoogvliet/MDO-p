<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import { computed } from 'vue'
import type { CarePlanItem, JourneyEvent, LifeStoryEntry, Phase } from '@/api/types'
import BookEvent from '@/components/book/BookEvent.vue'
import CareLevel from '@/components/shared/CareLevel.vue'
import { nowIndex, phaseStatus } from '@/lib/derive'
import { formatDate, formatDuration, formatPeriod } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  phase: Phase
  number: number
  events: JourneyEvent[]
  lifeStoryByEvent: Map<string, LifeStoryEntry[]>
  carePlanByEvent: Map<string, CarePlanItem[]>
  referenceDate: string
}>()

const settings = useSettingsStore()

const status = computed(() => phaseStatus(props.phase, props.referenceDate))
/** Position of the "Nu" marker; only in the current chapter. */
const nowAt = computed(() =>
  status.value === 'huidig' ? nowIndex(props.events, props.referenceDate) : -1,
)
</script>

<template>
  <section :id="`hoofdstuk-${phase.id}`" v-reveal class="chapter" :class="status">
    <header class="chapter-header">
      <p class="eyebrow">
        Hoofdstuk {{ number }}
        <span class="status">· {{ settings.wording.phaseStatus[status] }}</span>
      </p>
      <h2>
        {{ phase.title }}
        <span v-if="status === 'verwacht'" class="expected">{{
          settings.wording.expectedSuffix
        }}</span>
      </h2>
      <p class="period">
        {{ formatPeriod(phase.from, phase.to) }} · {{ formatDuration(phase.from, phase.to) }}
      </p>
      <p class="summary">{{ phase.summary }}</p>
      <div class="care">
        <CareLevel v-if="!settings.isFamily" :level="phase.careLevel" />
        <p class="care-need">{{ phase.careNeed }}</p>
      </div>
    </header>

    <ol v-if="events.length" class="events">
      <template v-for="(event, index) in events" :key="event.id">
        <li v-if="index === nowAt" class="now-marker">
          <span>Nu · {{ formatDate(referenceDate) }}</span>
        </li>
        <li>
          <BookEvent
            :event="event"
            :life-story="lifeStoryByEvent.get(event.id) ?? []"
            :care-plan-items="carePlanByEvent.get(event.id) ?? []"
          />
        </li>
      </template>
      <li v-if="nowAt === events.length" class="now-marker">
        <span>Nu · {{ formatDate(referenceDate) }}</span>
      </li>
    </ol>
    <p v-else class="empty">In deze periode zijn geen gebeurtenissen vastgelegd.</p>
  </section>
</template>

<style scoped>
.chapter {
  scroll-margin-top: var(--space-5);
  padding-top: var(--space-7);
}

.chapter-header {
  margin-bottom: var(--space-5);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.eyebrow {
  margin: 0 0 var(--space-1);
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.huidig .status {
  color: var(--color-now);
  font-weight: 700;
}

h2 {
  font-family: var(--font-serif);
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 500;
}

.period {
  margin: var(--space-1) 0 0;
  color: var(--color-text-muted);
  font-size: 0.9375rem;
}

.summary {
  margin: var(--space-3) 0 0;
  font-family: var(--font-serif);
  font-size: 1.125rem;
  font-style: italic;
}

.care {
  margin-top: var(--space-3);
  display: grid;
  gap: var(--space-1);
}

.care-need {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--color-text-muted);
}

.events {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-5);
}

.now-marker {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--color-now);
  font-size: 0.8125rem;
  font-weight: 700;
}

.now-marker::before,
.now-marker::after {
  content: '';
  flex: 1;
  border-top: 2px dashed var(--color-now);
}

.verwacht .chapter-header {
  opacity: 0.85;
}

.expected {
  font-size: 0.875rem;
  font-family: var(--font-sans);
  color: var(--color-text-muted);
}

.empty {
  color: var(--color-text-muted);
}
</style>
