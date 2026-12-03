<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import type { JourneyResponse } from '@/api/types'
import CarePlanList from '@/components/shared/CarePlanList.vue'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()
</script>

<template>
  <section id="zorgplan" v-reveal class="book-care-plan">
    <p class="eyebrow">Nu</p>
    <h2>Het zorgplan</h2>
    <p class="intro">
      Wat er nu speelt, wat we willen bereiken, wat we daarvoor doen en wanneer we kijken of het
      werkt.{{ settings.wording.carePlanIntroMethod }}
    </p>
    <CarePlanList :journey="journey" />
  </section>
</template>

<style scoped>
.book-care-plan {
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
  color: var(--color-now);
  font-weight: 700;
}

h2 {
  font-family: var(--font-serif);
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 500;
}

.intro {
  color: var(--color-text-muted);
  margin: var(--space-1) 0 var(--space-4);
  max-width: 60ch;
}
</style>
