<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyEvent, JourneyResponse } from '@/api/types'
import PrepColumn from '@/components/prep/PrepColumn.vue'
import { formatDate, formatDaysLeft, formatNumber } from '@/lib/format'
import {
  actionProgress,
  eventsSinceLastMdo,
  measurementsSinceLastMdo,
  openActions,
} from '@/lib/mdo'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: []; selectEvent: [event: JourneyEvent] }>()

const progress = computed(() => actionProgress(props.journey))
const open = computed(() => openActions(props.journey))
const events = computed(() => eventsSinceLastMdo(props.journey))
const measurements = computed(() => measurementsSinceLastMdo(props.journey))
const percent = computed(() =>
  progress.value.total ? Math.round((progress.value.done / progress.value.total) * 100) : 0,
)

const settings = useSettingsStore()
</script>

<template>
  <PrepColumn
    title="Sindsdien"
    :count="progress.total ? `${progress.done}/${progress.total} acties` : undefined"
    action-label="Alle acties"
    @open="emit('open')"
  >
    <div
      v-if="progress.total"
      class="progress"
      role="progressbar"
      :aria-valuenow="progress.done"
      :aria-valuemin="0"
      :aria-valuemax="progress.total"
      :aria-label="`${progress.done} van ${progress.total} acties afgerond`"
    >
      <span :style="{ width: `${percent}%` }" />
    </div>

    <ul v-if="open.length" class="open" aria-label="Openstaande acties">
      <li v-for="action in open" :key="action.description">
        <span>{{ action.description }}</span>
        <span class="meta">
          {{ action.owner ?? 'Nog niemand toegewezen' }}
          <template v-if="action.daysLeft !== undefined">
            ·
            <strong :class="{ late: action.daysLeft < 0 }">{{
              formatDaysLeft(action.daysLeft)
            }}</strong>
          </template>
          <template v-else> · doorlopend</template>
        </span>
      </li>
    </ul>

    <ul
      v-if="events.length"
      class="events"
      :aria-label="`Gebeurtenissen sinds het ${settings.wording.mdo}`"
    >
      <li v-for="event in events" :key="event.id">
        <button type="button" @click="emit('selectEvent', event)">
          <time>{{ formatDate(event.date) }}</time>
          <span>{{ event.title }}</span>
        </button>
      </li>
    </ul>

    <ul v-if="measurements.length" class="measurements" aria-label="Nieuwe metingen">
      <li v-for="m in measurements" :key="m.measurement.id">
        {{ m.measurement.name }}:
        <strong>{{ formatNumber(m.before.value) }} → {{ formatNumber(m.latest.value) }}</strong>
        {{ m.measurement.unit }}
      </li>
    </ul>

    <p v-if="!open.length && !events.length && !measurements.length" class="empty">
      Nog niets nieuws sinds het laatste {{ settings.wording.mdo }}.
    </p>
  </PrepColumn>
</template>

<style scoped>
.progress {
  height: 6px;
  border-radius: 999px;
  background: var(--color-border);
  overflow: hidden;
  margin-bottom: var(--space-3);
}

.progress span {
  display: block;
  height: 100%;
  background: #2a7a34;
}

ul {
  list-style: none;
  margin: 0 0 var(--space-3);
  padding: 0;
  display: grid;
  gap: var(--space-1);
  font-size: 0.875rem;
}

.open li {
  display: grid;
  padding: var(--space-1) var(--space-2);
  border-left: 3px solid var(--color-now);
  background: var(--color-surface-muted);
  border-radius: 0 4px 4px 0;
}

.meta {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.late {
  color: var(--color-danger);
}

.events button {
  display: grid;
  grid-template-columns: 76px 1fr;
  gap: var(--space-2);
  width: 100%;
  border: 0;
  background: transparent;
  padding: 2px 0;
  text-align: left;
  font-size: 0.875rem;
  cursor: pointer;
}

.events button:hover span {
  text-decoration: underline;
}

time {
  color: var(--color-text-muted);
  font-size: 0.75rem;
  padding-top: 2px;
  white-space: nowrap;
}

.measurements li {
  color: var(--color-text-muted);
}

.measurements strong {
  color: var(--color-text);
}

.empty {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}
</style>
