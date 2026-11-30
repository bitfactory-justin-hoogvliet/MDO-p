<script setup lang="ts">
import { computed } from 'vue'
import type { CarePlanItem } from '@/api/types'
import { formatDate } from '@/lib/format'
import { CARE_PLAN_STATUS_LABELS, DOMAIN_LABELS } from '@/lib/labels'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ item: CarePlanItem; selected: boolean }>()

const emit = defineEmits<{ select: [] }>()

const settings = useSettingsStore()

const color = computed(() => DOMAIN_LABELS[props.item.domain].color)
const label = computed(
  () =>
    `${settings.wording.carePlanEvaluation} ${formatDate(props.item.evaluation.date)}: ${props.item.problem} (${CARE_PLAN_STATUS_LABELS[props.item.status].toLowerCase()})`,
)
</script>

<template>
  <button
    type="button"
    class="care-plan-marker"
    :class="[item.status, { selected }]"
    :style="{ '--marker-color': color }"
    :aria-label="label"
    :aria-pressed="selected"
    :title="label"
    @click="emit('select')"
  >
    <span class="flag" aria-hidden="true">{{ item.status === 'behaald' ? '✓' : '' }}</span>
    <span class="text" aria-hidden="true">{{ item.problem }}</span>
  </button>
</template>

<style scoped>
.care-plan-marker {
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 168px;
  padding: 0 6px 0 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  transform: translateX(-6px);
  text-align: left;
  cursor: pointer;
}

.flag {
  flex: none;
  display: grid;
  place-items: center;
  width: 12px;
  height: 12px;
  border-radius: 2px;
  border: 2px solid var(--marker-color);
  background: var(--color-surface);
  color: var(--marker-color);
  font-size: 0.5rem;
  font-weight: 700;
}

.behaald .flag {
  background: var(--marker-color);
  color: #fff;
}

.text {
  font-size: 0.75rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.behaald .text {
  color: var(--color-text-muted);
}

.care-plan-marker:hover .text {
  text-decoration: underline;
}

.selected {
  background: var(--color-surface);
  box-shadow: 0 0 0 2px var(--marker-color);
}
</style>
