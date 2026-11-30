<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyResponse, Phase } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import PhaseStrip from '@/components/dashboard/PhaseStrip.vue'
import CareLevel from '@/components/shared/CareLevel.vue'
import { phaseProgress } from '@/lib/dashboard'
import { currentPhase } from '@/lib/derive'
import { formatPeriod } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const emit = defineEmits<{ open: [phase: Phase] }>()

const settings = useSettingsStore()

const phase = computed(() => currentPhase(props.journey))
const number = computed(() => (phase.value ? props.journey.phases.indexOf(phase.value) + 1 : 0))
const progress = computed(() =>
  phase.value ? Math.round(phaseProgress(phase.value, props.journey.referenceDate) * 100) : 0,
)
</script>

<template>
  <DashboardTile
    title="Huidige fase"
    :detailable="Boolean(phase)"
    @open="phase && emit('open', phase)"
  >
    <template v-if="phase">
      <p class="eyebrow">Fase {{ number }} van {{ journey.phases.length }}</p>
      <p class="title">{{ phase.title }}</p>
      <p class="period">
        {{ formatPeriod(phase.from, phase.to) }} · {{ progress }}% van de periode verstreken
      </p>
      <CareLevel v-if="!settings.isFamily" :level="phase.careLevel" />
      <p class="need">{{ phase.careNeed }}</p>
    </template>
    <p v-else class="need">Er is geen fase die de peildatum bevat.</p>

    <PhaseStrip
      class="strip"
      :phases="journey.phases"
      :reference-date="journey.referenceDate"
      @select="emit('open', $event)"
    />
  </DashboardTile>
</template>

<style scoped>
p {
  margin: 0;
}

.eyebrow {
  font-size: 0.75rem;
  color: var(--color-now);
  font-weight: 600;
}

.title {
  font-family: var(--font-serif);
  font-size: 1.5rem;
  line-height: 1.2;
  margin: var(--space-1) 0;
}

.period {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  margin-bottom: var(--space-2);
}

.need {
  margin-top: var(--space-2);
  font-size: 0.9375rem;
}

.strip {
  margin-top: var(--space-4);
}
</style>
