<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyEvent, JourneyResponse } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import { latestMdoEvent } from '@/lib/derive'
import { formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: [event: JourneyEvent] }>()

const event = computed(() => latestMdoEvent(props.journey))

const settings = useSettingsStore()
</script>

<template>
  <DashboardTile
    :title="`Laatste ${settings.wording.mdo}`"
    :detailable="Boolean(event)"
    @open="event && emit('open', event)"
  >
    <template v-if="event?.mdo">
      <p class="date">
        {{ formatDate(event.date) }} · {{ event.mdo.participants.length }} deelnemers
      </p>
      <ul class="topics">
        <li v-for="topic in event.mdo.topics" :key="topic.title">
          <span class="topic">{{ topic.title }}</span>
          <span class="decision">{{
            topic.decision ?? 'Nog geen besluit; eerst in kaart brengen.'
          }}</span>
        </li>
      </ul>
    </template>
    <p v-else class="date">Er is nog geen {{ settings.wording.mdo }} vastgelegd.</p>
  </DashboardTile>
</template>

<style scoped>
.date {
  margin: 0 0 var(--space-3);
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.topics {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-3);
}

li {
  display: grid;
  gap: 2px;
}

.topic {
  font-weight: 600;
}

.decision {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}
</style>
