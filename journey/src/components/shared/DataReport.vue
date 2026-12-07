<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import { FIELD_STATUS_EXPLANATIONS, missingFields } from '@/lib/availability'
import { useJourneyStore } from '@/stores/journey'

/**
 * Bottom of the page: everything that went wrong with the data. What the AI did not fetch, what
 * came in empty, and what was left out or adjusted while loading (see lib/dataCheck). The rest
 * of the journey is shown as usual. Renders nothing when the data is complete.
 */
const props = defineProps<{ journey: JourneyResponse }>()

const journeyStore = useJourneyStore()

const missing = computed(() => missingFields(props.journey))
const issues = computed(() => journeyStore.issues)

const hasReport = computed(
  () =>
    missing.value.notFetched.length > 0 ||
    missing.value.empty.length > 0 ||
    issues.value.length > 0,
)
</script>

<template>
  <section v-if="hasReport" id="datacontrole" class="data-report" aria-labelledby="datacontrole-h">
    <h2 id="datacontrole-h">Controle van de opgehaalde data</h2>
    <p class="intro">
      Deze onderdelen ontbraken of konden niet worden ingeladen. De rest van de journey is wel
      getoond.
    </p>

    <div v-if="issues.length" class="group issues">
      <h3>Niet ingeladen of aangepast</h3>
      <ul>
        <li v-for="issue in issues" :key="issue.path + issue.problem">
          <span class="what">
            {{ issue.label }}<template v-if="issue.item">: “{{ issue.item }}”</template>
          </span>
          <span class="fix">{{ issue.fix }}</span>
          <span class="problem">{{ issue.problem }}</span>
          <code class="path">{{ issue.path }}</code>
        </li>
      </ul>
    </div>

    <div v-if="missing.notFetched.length" class="group niet-opgehaald">
      <h3>Niet opgehaald door de AI</h3>
      <p class="explanation">{{ FIELD_STATUS_EXPLANATIONS['niet-opgehaald'] }}</p>
      <ul class="chips">
        <li v-for="field in missing.notFetched" :key="field.path" :title="field.path">
          {{ field.label }}
        </li>
      </ul>
    </div>

    <div v-if="missing.empty.length" class="group leeg">
      <h3>Leeg aangeleverd</h3>
      <p class="explanation">{{ FIELD_STATUS_EXPLANATIONS.leeg }}</p>
      <ul class="chips">
        <li v-for="field in missing.empty" :key="field.path" :title="field.path">
          {{ field.label }}
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.data-report {
  margin-top: var(--space-7);
  padding: var(--space-5);
  background: var(--color-surface);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  display: grid;
  gap: var(--space-4);
  scroll-margin-top: var(--space-4);
}

h2 {
  font-size: 1.125rem;
}

h3 {
  font-size: 0.9375rem;
  margin-bottom: var(--space-2);
}

.intro,
.explanation {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.explanation {
  margin-bottom: var(--space-2);
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.issues ul {
  display: grid;
  gap: var(--space-2);
}

.issues li {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2px var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-left: 3px solid var(--color-danger);
  background: var(--color-surface-muted);
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
}

.what {
  font-weight: 600;
}

.fix {
  color: var(--color-danger);
  text-align: right;
}

.problem {
  grid-column: 1 / -1;
  color: var(--color-text-muted);
}

.path {
  grid-column: 1 / -1;
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.chips li {
  font-size: 0.8125rem;
  border: 1px dashed var(--color-border);
  border-radius: 999px;
  padding: 2px 10px;
  color: var(--color-text-muted);
  background: var(--color-surface-muted);
}

.niet-opgehaald h3 {
  color: var(--color-proposal);
}

.niet-opgehaald .chips li {
  color: var(--color-proposal);
  background: var(--color-proposal-soft);
  border-color: color-mix(in srgb, var(--color-proposal) 40%, transparent);
}

@media (width <= 560px) {
  .issues li {
    grid-template-columns: 1fr;
  }

  .fix {
    text-align: left;
  }
}
</style>
