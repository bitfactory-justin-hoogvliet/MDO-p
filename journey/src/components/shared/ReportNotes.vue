<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import { computed } from 'vue'
import type { JourneyResponse, TextPoint } from '@/api/types'
import { sortByDate } from '@/lib/derive'
import MissingData from '@/components/shared/MissingData.vue'
import { formatDate } from '@/lib/format'
import { useJourneyStore } from '@/stores/journey'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const keyPoints = computed(() => props.journey.keyPoints ?? [])
/** Most recent first; points without a date at the end. */
const attentionPoints = computed<TextPoint[]>(() => {
  const points = props.journey.attentionPoints ?? []
  const dated = points.filter((p): p is TextPoint & { date: string } => !!p.date)
  return [...sortByDate(dated).reverse(), ...points.filter((p) => !p.date)]
})
const abbreviations = computed(() => props.journey.abbreviations ?? [])

const journeyStore = useJourneyStore()
const settings = useSettingsStore()
</script>

<template>
  <section v-reveal class="report-notes" aria-labelledby="report-notes-title">
    <h2 id="report-notes-title" class="eyebrow">Uit de rapportages</h2>

    <div class="columns">
      <div class="column">
        <h3>Kernpunten</h3>
        <MissingData v-if="!keyPoints.length" :status="journeyStore.fieldStatus('keyPoints')" />
        <ul v-else>
          <li v-for="point in keyPoints" :key="`${point.date}-${point.text}`">
            <span v-if="point.date" class="date">{{ formatDate(point.date) }}</span>
            {{ point.text }}
          </li>
        </ul>
      </div>
      <div class="column">
        <h3>Aandachtspunten</h3>
        <MissingData
          v-if="!attentionPoints.length"
          :status="journeyStore.fieldStatus('attentionPoints')"
        />
        <ul v-else>
          <li v-for="point in attentionPoints" :key="`${point.date}-${point.text}`">
            <span v-if="point.date" class="date">{{ formatDate(point.date) }}</span>
            {{ point.text }}
          </li>
        </ul>
      </div>
    </div>

    <!-- Abbreviations are for professionals; the family view leaves them out. -->
    <p v-if="!settings.isFamily && !abbreviations.length" class="abbreviations-missing">
      <MissingData :status="journeyStore.fieldStatus('abbreviations')" label="Afkortingen" />
    </p>
    <details v-else-if="abbreviations.length" class="abbreviations">
      <summary>Afkortingen ({{ abbreviations.length }})</summary>
      <dl>
        <template v-for="item in abbreviations" :key="item.abbreviation">
          <dt>{{ item.abbreviation }}</dt>
          <dd>{{ item.meaning }}</dd>
        </template>
      </dl>
    </details>
  </section>
</template>

<style scoped>
.report-notes {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  margin-bottom: var(--space-5);
  display: grid;
  gap: var(--space-3);
}

.eyebrow {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-accent);
}

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: var(--space-3);
}

.column {
  background: var(--color-surface-muted);
  border-radius: var(--radius);
  padding: var(--space-3) var(--space-4);
}

h3 {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: var(--space-2);
}

ul {
  margin: 0;
  padding-left: 1.1em;
  display: grid;
  gap: var(--space-1);
  font-size: 0.9375rem;
}

.date {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
  margin-right: var(--space-1);
}

.abbreviations-missing {
  margin: 0;
}

.abbreviations summary {
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-accent);
}

dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-1) var(--space-3);
  margin: var(--space-2) 0 0;
  font-size: 0.875rem;
}

dt {
  font-weight: 700;
}

dd {
  margin: 0;
  color: var(--color-text-muted);
}
</style>
