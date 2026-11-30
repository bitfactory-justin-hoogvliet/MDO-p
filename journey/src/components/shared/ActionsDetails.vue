<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyEvent, JourneyResponse } from '@/api/types'
import { upcomingEvents } from '@/lib/dashboard'
import { mdoActions } from '@/lib/mdo'
import { formatDate, formatDaysLeft } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ selectEvent: [event: JourneyEvent] }>()

const actions = computed(() => mdoActions(props.journey))
const upcoming = computed(() => upcomingEvents(props.journey, Number.POSITIVE_INFINITY))

const settings = useSettingsStore()
</script>

<template>
  <div class="actions-details">
    <section>
      <h3>Acties uit het laatste {{ settings.wording.mdo }}</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">Actie</th>
            <th scope="col">Wie</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="action in actions" :key="action.description" :class="action.status">
            <td>
              {{ action.description }}
              <span class="topic">{{ action.topic }}</span>
            </td>
            <td>{{ action.owner ?? '–' }}</td>
            <td>
              <template v-if="action.status === 'afgerond'">
                <span class="done">✓ Afgerond</span>
                <span v-if="action.completedOn" class="topic">{{
                  formatDate(action.completedOn)
                }}</span>
              </template>
              <template v-else-if="action.deadline && action.daysLeft !== undefined">
                Open, vóór {{ formatDate(action.deadline) }}
                <span class="topic" :class="{ late: action.daysLeft < 0 }">{{
                  formatDaysLeft(action.daysLeft)
                }}</span>
              </template>
              <template v-else>Open, doorlopend</template>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section>
      <h3>Gepland en verwacht</h3>
      <ul>
        <li v-for="event in upcoming" :key="event.id">
          <button type="button" @click="emit('selectEvent', event)">
            <time>{{ formatDate(event.date) }}</time>
            <span>{{ event.title }}</span>
            <span class="topic">{{ settings.wording.eventStatus[event.status] }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.actions-details {
  display: grid;
  gap: var(--space-5);
}

h3 {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: var(--space-2);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

th {
  text-align: left;
  font-size: 0.75rem;
  color: var(--color-text-muted);
  border-bottom: 1px solid var(--color-border);
  padding: var(--space-1) var(--space-2) var(--space-1) 0;
}

td {
  vertical-align: top;
  padding: var(--space-2) var(--space-2) var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
}

.done {
  color: #2a7a34;
  font-weight: 600;
}

tr.afgerond td:first-child {
  color: var(--color-text-muted);
}

.late {
  color: var(--color-danger);
  font-weight: 600;
}

.topic {
  display: block;
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 2px;
}

button {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 0 var(--space-2);
  width: 100%;
  padding: var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  font-size: 0.875rem;
  cursor: pointer;
}

button:hover {
  background: var(--color-surface-muted);
}

time {
  grid-row: span 2;
  color: var(--color-text-muted);
}
</style>
