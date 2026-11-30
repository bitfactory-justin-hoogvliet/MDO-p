<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import AudienceToggle from '@/components/shared/AudienceToggle.vue'
import { age, formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const clientAge = computed(() => age(props.journey.client.birthDate, props.journey.referenceDate))

const settings = useSettingsStore()
</script>

<template>
  <header class="journey-header">
    <p class="ai-note" role="note">
      <span class="ai-mark" aria-hidden="true">✦</span>
      Deze informatie is met behulp van AI samengesteld uit het dossier. Controleer belangrijke
      zaken altijd bij het zorgteam.
    </p>
    <div class="demo-note" role="note">Demo · alle gegevens zijn fictief</div>
    <div class="bar">
      <div class="identity">
        <span class="brand">Patiëntjourney</span>
        <h1 class="client">
          {{ journey.client.name }}
          <span class="meta">{{ clientAge }} jaar · {{ journey.client.ward }}</span>
        </h1>
      </div>
      <div class="actions">
        <span class="reference">
          {{ settings.wording.referenceDate }}
          <strong>{{ formatDate(journey.referenceDate) }}</strong>
        </span>
        <AudienceToggle />
      </div>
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

.reference strong {
  color: var(--color-now);
}
</style>
