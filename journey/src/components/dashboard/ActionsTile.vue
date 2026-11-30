<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyEvent, JourneyResponse } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import { upcomingEvents } from '@/lib/dashboard'
import { openActions } from '@/lib/mdo'
import { formatDate, formatDaysLeft } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: []; selectEvent: [event: JourneyEvent] }>()

const actions = computed(() => openActions(props.journey))
const upcoming = computed(() => upcomingEvents(props.journey, 3))

const settings = useSettingsStore()
</script>

<template>
  <DashboardTile title="Afspraken en wat komt" @open="emit('open')">
    <p class="label">Acties uit het laatste {{ settings.wording.mdo }}</p>
    <ul class="actions">
      <li v-for="action in actions" :key="action.description">
        <span class="text">{{ action.description }}</span>
        <span class="meta">
          {{ action.owner ?? 'Nog niemand toegewezen' }}
          <template v-if="action.daysLeft !== undefined">
            ·
            <strong :class="{ soon: action.daysLeft <= 7 }">{{
              formatDaysLeft(action.daysLeft)
            }}</strong>
          </template>
        </span>
      </li>
    </ul>

    <p class="label upcoming-label">Gepland en verwacht</p>
    <ul class="upcoming">
      <li v-for="event in upcoming" :key="event.id">
        <button type="button" @click="emit('selectEvent', event)">
          <time>{{ formatDate(event.date) }}</time>
          <span class="title">{{ event.title }}</span>
          <span class="status">{{ settings.wording.eventStatus[event.status] }}</span>
        </button>
      </li>
    </ul>
  </DashboardTile>
</template>

<style scoped>
.label {
  margin: 0 0 var(--space-2);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.upcoming-label {
  margin-top: var(--space-4);
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-1);
}

.actions li {
  display: grid;
  padding: var(--space-2) var(--space-3);
  border-left: 3px solid var(--color-accent);
  background: var(--color-surface-muted);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  font-size: 0.875rem;
}

.meta {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.soon {
  color: var(--color-now);
}

.upcoming button {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 0 var(--space-2);
  width: 100%;
  padding: var(--space-2);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  font-size: 0.875rem;
  cursor: pointer;
}

.upcoming button:hover {
  border-color: var(--color-accent);
}

time {
  grid-row: span 2;
  color: var(--color-text-muted);
}

.status {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}
</style>
