<script setup lang="ts">
import { computed } from 'vue'
import type { Measurement } from '@/api/types'
import DashboardTile from '@/components/dashboard/DashboardTile.vue'
import MeasurementChart from '@/components/shared/MeasurementChart.vue'
import { measurementTrend } from '@/lib/dashboard'
import { formatDate, formatDelta, formatNumber } from '@/lib/format'

const props = defineProps<{ measurement: Measurement; referenceDate: string }>()

const emit = defineEmits<{ open: [] }>()

const trend = computed(() => measurementTrend(props.measurement))
</script>

<template>
  <DashboardTile :title="measurement.name" @open="emit('open')">
    <template v-if="trend">
      <p class="value">
        {{ formatNumber(trend.last.value) }}
        <span class="unit">{{ measurement.unit }}</span>
      </p>
      <p class="when">gemeten {{ formatDate(trend.last.date) }}</p>
      <p v-if="trend.previous && trend.sincePrevious !== undefined" class="delta">
        <strong>{{ formatDelta(trend.sincePrevious) }}</strong>
        sinds {{ formatDate(trend.previous.date) }}
        <span class="muted">· {{ formatDelta(trend.sinceStart) }} sinds het begin</span>
      </p>
    </template>
    <MeasurementChart
      class="spark"
      :measurement="measurement"
      :reference-date="referenceDate"
      compact
    />
  </DashboardTile>
</template>

<style scoped>
p {
  margin: 0;
}

.value {
  font-size: 2rem;
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.unit {
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--color-text-muted);
}

.when,
.muted {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.delta {
  margin-top: var(--space-2);
  font-size: 0.875rem;
}

/* The compact chart brings its own card styling; flatten it inside the tile. */
.spark {
  margin-top: var(--space-3);
  border: 0;
  padding: 0;
}

.spark :deep(figcaption) {
  display: none;
}
</style>
