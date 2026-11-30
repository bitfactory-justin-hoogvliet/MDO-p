<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyEvent, JourneyResponse } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import ChangeArrow from '@/components/shared/ChangeArrow.vue'
import DomainTag from '@/components/shared/DomainTag.vue'
import { latestChanges } from '@/lib/dashboard'
import { formatDate } from '@/lib/format'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: []; selectEvent: [event: JourneyEvent] }>()

const changes = computed(() => latestChanges(props.journey, 5))
</script>

<template>
  <DashboardTile title="Laatste veranderingen" @open="emit('open')">
    <ul class="changes">
      <li v-for="{ event, change } in changes" :key="event.id + change.to">
        <div class="meta">
          <DomainTag :domain="change.domain" />
          <button type="button" class="date" @click="emit('selectEvent', event)">
            {{ formatDate(event.date) }}
          </button>
        </div>
        <ChangeArrow :from="change.from" :to="change.to" />
      </li>
    </ul>
  </DashboardTile>
</template>

<style scoped>
.changes {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
}

li {
  padding: var(--space-2) 0;
  border-top: 1px solid var(--color-border);
  font-size: 0.875rem;
}

li:first-child {
  border-top: 0;
  padding-top: 0;
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}

.date {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 0.75rem;
  color: var(--color-accent);
  cursor: pointer;
}

.date:hover {
  text-decoration: underline;
}
</style>
