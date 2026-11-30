<script setup lang="ts">
import type { JourneyEvent } from '@/api/types'
import PrepColumn from '@/components/prep/PrepColumn.vue'
import { formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ event: JourneyEvent | undefined }>()

const emit = defineEmits<{ open: [] }>()

const settings = useSettingsStore()
</script>

<template>
  <PrepColumn
    :title="`Besproken in het laatste ${settings.wording.mdo}`"
    :action-label="event?.mdo ? 'Volledig verslag' : undefined"
    @open="emit('open')"
  >
    <template v-if="event?.mdo">
      <p class="date">
        {{ formatDate(event.date) }} · {{ event.mdo.participants.length }} deelnemers
      </p>
      <ol class="topics">
        <li v-for="topic in event.mdo.topics" :key="topic.title">
          <span class="topic">{{ topic.title }}</span>
          <span class="decision">{{
            topic.decision ?? 'Nog geen besluit; eerst in kaart brengen.'
          }}</span>
        </li>
      </ol>
    </template>
    <p v-else class="date">Er is nog geen {{ settings.wording.mdo }} vastgelegd.</p>
  </PrepColumn>
</template>

<style scoped>
.date {
  margin: 0 0 var(--space-2);
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.topics {
  margin: 0;
  padding-left: var(--space-4);
  display: grid;
  gap: var(--space-2);
}

li {
  font-size: 0.875rem;
}

.topic {
  display: block;
  font-weight: 600;
}

.decision {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--color-text-muted);
}
</style>
