<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import AudienceToggle from '@/components/shared/AudienceToggle.vue'
import BrandLogo from '@/components/shared/BrandLogo.vue'
import MissingData from '@/components/shared/MissingData.vue'
import { FIELD_STATUS_EXPLANATIONS, fieldLabel, missingFields } from '@/lib/availability'
import { age, formatDate } from '@/lib/format'
import { useJourneyStore } from '@/stores/journey'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const clientAge = computed(() =>
  props.journey.client.birthDate
    ? age(props.journey.client.birthDate, props.journey.referenceDate)
    : undefined,
)

const settings = useSettingsStore()
const journeyStore = useJourneyStore()

const meta = computed(() => props.journey.meta)

/** Local demo data is fully fictional; flow data can have some fields filled with demo values. */
const demoNote = computed(() => {
  if (journeyStore.source === 'demo') return 'Demo · alle gegevens zijn fictief'
  if (!meta.value?.demoData) return null
  const fields = [...new Set(meta.value.demoFields.map(fieldLabel))]
  return fields.length ? `Demo · fictief ingevuld: ${fields.join(', ')}` : 'Demo · deels fictief'
})

/** What the source left empty or did not send at all. */
const missing = computed(() => missingFields(props.journey))

/** In the family view: without family texts, the professional texts are shown. */
const familyTextsStatus = computed(() =>
  settings.isFamily ? journeyStore.fieldStatus('family') : 'gevuld',
)

const hasNotices = computed(
  () =>
    (meta.value?.warnings.length ?? 0) > 0 ||
    missing.value.empty.length > 0 ||
    missing.value.notFetched.length > 0 ||
    familyTextsStatus.value !== 'gevuld',
)
</script>

<template>
  <header class="journey-header">
    <p class="ai-note" role="note">
      <span class="ai-mark" aria-hidden="true">✦</span>
      <template v-if="meta?.disclaimer">{{ meta.disclaimer }}</template>
      <template v-else>
        Deze informatie is met behulp van AI samengesteld uit het dossier. Controleer belangrijke
        zaken altijd bij het zorgteam.
      </template>
    </p>
    <div v-if="demoNote" class="demo-note" role="note">{{ demoNote }}</div>
    <div class="bar">
      <div class="identity">
        <BrandLogo :size="40" />
        <div class="identity-text">
          <span class="brand">Patiëntjourney</span>
          <h1 class="client">
            <template v-if="journey.client.name">{{ journey.client.name }}</template>
            <MissingData v-else :status="journeyStore.fieldStatus('client.name')" label="Naam" />
            <span class="meta">
              <template v-if="clientAge !== undefined">{{ clientAge }} jaar</template>
              <MissingData
                v-else
                :status="journeyStore.fieldStatus('client.birthDate')"
                label="Leeftijd"
              />
              ·
              <template v-if="journey.client.ward">{{ journey.client.ward }}</template>
              <MissingData
                v-else
                :status="journeyStore.fieldStatus('client.ward')"
                label="Afdeling"
              />
            </span>
          </h1>
        </div>
      </div>
      <div class="actions">
        <span v-if="meta?.status" class="status">{{ meta.status }}</span>
        <span class="reference">
          {{ settings.wording.referenceDate }}
          <strong>{{ formatDate(journey.referenceDate) }}</strong>
        </span>
        <AudienceToggle />
      </div>
    </div>
    <div v-if="hasNotices" class="notices">
      <ul v-if="meta?.warnings.length" class="warnings" role="alert">
        <li v-for="warning in meta.warnings" :key="warning">{{ warning }}</li>
      </ul>
      <p v-if="missing.notFetched.length" class="missing niet-opgehaald">
        <strong :title="FIELD_STATUS_EXPLANATIONS['niet-opgehaald']">Niet opgehaald:</strong>
        {{ missing.notFetched.map((f) => f.label).join(', ') }}
      </p>
      <p v-if="missing.empty.length" class="missing leeg">
        <strong :title="FIELD_STATUS_EXPLANATIONS.leeg">Niet gevuld:</strong>
        {{ missing.empty.map((f) => f.label).join(', ') }}
      </p>
      <p v-if="familyTextsStatus !== 'gevuld'" class="missing">
        Teksten voor familie zijn
        {{ familyTextsStatus === 'leeg' ? 'niet gevuld' : 'niet opgehaald' }}; u ziet de teksten
        voor het zorgteam.
      </p>
    </div>
  </header>
</template>

<style scoped>
.journey-header {
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.ai-note {
  margin: 0;
  display: flex;
  justify-content: center;
  align-items: baseline;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  background: #efe9fb;
  color: #4b2e83;
  font-size: 0.875rem;
  text-align: center;
  border-bottom: 1px solid #ddd2f3;
}

.ai-mark {
  flex: none;
  font-size: 1rem;
}

.demo-note {
  background: var(--color-proposal-soft);
  color: var(--color-proposal);
  font-size: 0.75rem;
  text-align: center;
  padding: 2px var(--space-4);
}

.bar {
  max-width: var(--content-width);
  margin: 0 auto;
  padding: var(--space-3) var(--space-4);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.identity {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.brand {
  display: block;
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.client {
  font-size: 1.125rem;
  font-weight: 600;
}

.meta {
  font-weight: 400;
  color: var(--color-text-muted);
  font-size: 0.9375rem;
  margin-left: var(--space-2);
}

.actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex-wrap: wrap;
}

.reference {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.status {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-proposal);
  background: var(--color-proposal-soft);
  border-radius: 999px;
  padding: 2px 10px;
}

.notices {
  max-width: var(--content-width);
  margin: 0 auto;
  padding: 0 var(--space-4) var(--space-3);
  display: grid;
  gap: var(--space-1);
  font-size: 0.875rem;
}

.warnings {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  list-style: none;
  border-left: 3px solid var(--color-now);
  background: #fff4ed;
  border-radius: var(--radius-sm);
}

.warnings li::before {
  content: '⚠ ';
  color: var(--color-now);
}

.missing {
  margin: 0;
  color: var(--color-text-muted);
}

.missing strong {
  color: var(--color-text);
}

.missing.niet-opgehaald strong {
  color: var(--color-proposal);
}

.reference strong {
  color: var(--color-now);
}
</style>
