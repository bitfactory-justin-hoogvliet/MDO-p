<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import { latestMdoEvent } from '@/lib/derive'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: [] }>()

const proposals = computed(() => latestMdoEvent(props.journey)?.mdo?.lifeStoryProposals ?? [])

const settings = useSettingsStore()
</script>

<template>
  <DashboardTile title="Levensverhaal" @open="emit('open')">
    <ul class="story">
      <li v-for="entry in journey.lifeStory" :key="entry.id">{{ entry.text }}</li>
    </ul>
    <p v-if="proposals.length" class="proposals">
      {{ proposals.length }} voorstellen uit het {{ settings.wording.mdo }} wachten op bespreking
    </p>
  </DashboardTile>
</template>

<style scoped>
.story {
  margin: 0;
  padding-left: var(--space-4);
  display: grid;
  gap: var(--space-1);
  font-family: var(--font-serif);
  font-size: 1.0625rem;
}

.proposals {
  margin: var(--space-3) 0 0;
  display: inline-block;
  font-size: 0.8125rem;
  color: var(--color-proposal);
  background: var(--color-proposal-soft);
  border-radius: var(--radius-sm);
  padding: var(--space-1) var(--space-3);
}
</style>
