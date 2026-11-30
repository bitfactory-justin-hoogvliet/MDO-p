<script setup lang="ts">
import type { JourneyEvent, Phase } from '@/api/types'
import CareLevel from '@/components/shared/CareLevel.vue'
import { formatDate, formatDuration } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ phase: Phase; events: JourneyEvent[] }>()

const emit = defineEmits<{ selectEvent: [event: JourneyEvent] }>()

const settings = useSettingsStore()
</script>

<template>
  <div class="phase-details">
    <p class="summary">{{ phase.summary }}</p>

    <section>
      <h3>Zorgbehoefte</h3>
      <CareLevel v-if="!settings.isFamily" :level="phase.careLevel" />
      <p>{{ phase.careNeed }}</p>
    </section>

    <section>
      <h3>Duur</h3>
      <p>{{ formatDuration(phase.from, phase.to) }}</p>
    </section>

    <section v-if="events.length">
      <h3>Gebeurtenissen in deze fase</h3>
      <ul class="events">
        <li v-for="event in events" :key="event.id">
          <button type="button" @click="emit('selectEvent', event)">
            <time>{{ formatDate(event.date) }}</time>
            <span>{{ event.title }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.phase-details {
  display: grid;
  gap: var(--space-4);
}

.summary {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.0625rem;
  font-style: italic;
}

h3 {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: var(--space-2);
}

p {
  margin: var(--space-1) 0 0;
}

.events {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 2px;
}

.events button {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-size: 0.875rem;
}

.events button:hover {
  background: var(--color-surface-muted);
}

time {
  color: var(--color-text-muted);
}
</style>
