<script setup lang="ts">
import { vReveal } from '@/lib/reveal'
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import { currentPhase, latestMdoEvent } from '@/lib/derive'
import { formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()

const current = computed(() => currentPhase(props.journey))
const currentNumber = computed(() =>
  current.value ? props.journey.phases.indexOf(current.value) + 1 : 0,
)
const mdo = computed(() => latestMdoEvent(props.journey))

const journeyStore = useJourneyStore()
</script>

<template>
  <header v-reveal class="cover">
    <p class="eyebrow">Levensboek</p>
    <h1>{{ journey.client.name }}</h1>
    <p class="subtitle">
      Geboren {{ formatDate(journey.client.birthDate) }} · woont sinds
      {{ formatDate(journey.admissionDate) }} op {{ journey.client.ward }}
    </p>
    <p v-if="!settings.isFamily" class="meta">
      Dossier {{ journey.client.recordNumber }} · {{ journey.client.diagnoses.join(', ') }}
    </p>

    <section class="story" aria-labelledby="story-title">
      <h2 id="story-title">Levensverhaal in het kort</h2>
      <MissingData
        v-if="!journey.lifeStory.length"
        :status="journeyStore.fieldStatus('lifeStory')"
        label="Levensverhaal"
      />
      <ul v-else>
        <li v-for="entry in journey.lifeStory" :key="entry.id">{{ entry.text }}</li>
      </ul>
      <a
        v-if="mdo?.mdo?.lifeStoryProposals.length"
        class="proposals-link"
        :href="`#gebeurtenis-${mdo.id}`"
      >
        Het {{ settings.wording.mdo }} van {{ formatDate(mdo.date) }} stelt
        {{ mdo.mdo.lifeStoryProposals.length }} aanvullingen voor →
      </a>
    </section>

    <a v-if="current" class="now" :href="`#hoofdstuk-${current.id}`">
      <span class="now-label">Nu</span>
      Hoofdstuk {{ currentNumber }}: {{ current.title }}
    </a>
  </header>
</template>

<style scoped>
.cover {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  padding: var(--space-7) var(--space-6) var(--space-6);
  text-align: center;
}

.eyebrow {
  margin: 0 0 var(--space-2);
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

h1 {
  font-family: var(--font-serif);
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 500;
}

.subtitle {
  margin: var(--space-2) 0 0;
  color: var(--color-text-muted);
}

.meta {
  margin: var(--space-1) 0 0;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.story {
  margin: var(--space-6) auto 0;
  max-width: 560px;
  text-align: left;
  font-family: var(--font-serif);
  font-size: 1.0625rem;
}

.story h2 {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  text-align: center;
  margin-bottom: var(--space-3);
}

.story ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: var(--space-2);
}

.story li {
  padding-left: var(--space-5);
  position: relative;
}

.story li::before {
  content: '❦';
  position: absolute;
  left: 0;
  color: var(--color-border);
}

.proposals-link {
  display: inline-block;
  margin-top: var(--space-3);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  color: var(--color-proposal);
  background: var(--color-proposal-soft);
  border-radius: var(--radius-sm);
  padding: var(--space-1) var(--space-3);
  text-decoration: none;
}

.now {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-6);
  color: var(--color-text);
  text-decoration: none;
  font-weight: 500;
}

.now-label {
  background: var(--color-now);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  border-radius: 999px;
  padding: 2px 8px;
}

@media (width < 600px) {
  .cover {
    padding: var(--space-6) var(--space-4) var(--space-5);
  }
}
</style>
