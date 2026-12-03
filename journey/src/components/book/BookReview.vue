<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import type { Measurement } from '@/api/types'
import ChangeList from '@/components/shared/ChangeList.vue'
import MeasurementChart from '@/components/shared/MeasurementChart.vue'
import type { DomainChange } from '@/lib/derive'

defineProps<{
  changes: DomainChange[]
  measurements: Measurement[]
  referenceDate: string
}>()
</script>

<template>
  <section id="terugblik" v-reveal class="review">
    <p class="eyebrow">Terugblik</p>
    <h2>Wat veranderde er sinds het begin?</h2>
    <p class="intro">Per onderwerp: hoe het was bij de eerste verandering, en hoe het nu is.</p>
    <ChangeList :changes="changes" />

    <template v-if="measurements.length">
      <h3>Verloop in cijfers</h3>
      <div class="charts">
        <MeasurementChart
          v-for="measurement in measurements"
          :key="measurement.id"
          :measurement="measurement"
          :reference-date="referenceDate"
        />
      </div>
    </template>
  </section>
</template>

<style scoped>
.review {
  scroll-margin-top: var(--space-5);
  margin-top: var(--space-7);
  padding-top: var(--space-6);
  border-top: 3px double var(--color-border);
}

.eyebrow {
  margin: 0 0 var(--space-1);
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

h2 {
  font-family: var(--font-serif);
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 500;
}

.intro {
  color: var(--color-text-muted);
  margin: var(--space-1) 0 var(--space-4);
}

h3 {
  margin: var(--space-6) 0 var(--space-3);
  font-size: 1.125rem;
}

.charts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--space-3);
}
</style>
