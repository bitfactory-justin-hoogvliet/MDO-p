<script setup lang="ts">
import { computed } from 'vue'
import type { Phase } from '@/api/types'
import { phaseStatus } from '@/lib/derive'
import { formatPeriod } from '@/lib/format'
import { CARE_LEVEL_LABELS } from '@/lib/labels'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  phase: Phase
  referenceDate: string
  selected: boolean
}>()

const emit = defineEmits<{ select: [] }>()

const settings = useSettingsStore()

const status = computed(() => phaseStatus(props.phase, props.referenceDate))
const label = computed(
  () =>
    `Fase ${props.phase.title}, ${formatPeriod(props.phase.from, props.phase.to)}, ${settings.wording.phaseStatus[status.value].toLowerCase()}`,
)
</script>

<template>
  <button
    type="button"
    class="phase-band"
    :class="[status, { selected }]"
    :style="{ '--band-color': `var(--care-${phase.careLevel})` }"
    :aria-label="label"
    :aria-pressed="selected"
    :title="label"
    @click="emit('select')"
  >
    <span class="title">{{ phase.title }}</span>
    <span v-if="!settings.isFamily" class="care">
      {{ CARE_LEVEL_LABELS[phase.careLevel] }} · {{ phase.careLevel }}/5
    </span>
    <span v-else class="care">{{ formatPeriod(phase.from, phase.to) }}</span>
  </button>
</template>

<style scoped>
.phase-band {
  display: grid;
  align-content: center;
  gap: 2px;
  width: 100%;
  height: 100%;
  padding: 0 var(--space-2);
  border: 0;
  border-right: 2px solid var(--color-bg);
  background: var(--band-color);
  text-align: left;
  overflow: hidden;
  cursor: pointer;
}

.phase-band.verwacht {
  background: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--band-color) 55%, white) 0 6px,
    color-mix(in srgb, var(--band-color) 25%, white) 6px 12px
  );
}

.phase-band:hover,
.phase-band.selected {
  box-shadow: inset 0 0 0 2px var(--color-text);
}

.title,
.care {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.title {
  font-size: 0.8125rem;
  font-weight: 600;
}

.care {
  font-size: 0.6875rem;
  color: rgb(31 41 51 / 75%);
}
</style>
