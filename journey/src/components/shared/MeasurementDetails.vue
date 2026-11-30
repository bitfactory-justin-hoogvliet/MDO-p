<script setup lang="ts">
import { computed } from 'vue'
import type { Measurement } from '@/api/types'
import MeasurementChart from '@/components/shared/MeasurementChart.vue'
import { sortByDate } from '@/lib/derive'
import { formatDate, formatDelta, formatNumber } from '@/lib/format'

const props = defineProps<{ measurement: Measurement; referenceDate: string }>()

/** Newest first, each with the change since the measurement before it. */
const rows = computed(() => {
  const values = sortByDate(props.measurement.values)
  return values
    .map((v, i) => {
      const before = values[i - 1]
      return { ...v, delta: before ? v.value - before.value : undefined }
    })
    .reverse()
})
</script>

<template>
  <div class="measurement-details">
    <MeasurementChart :measurement="measurement" :reference-date="referenceDate" />
    <table>
      <caption class="visually-hidden">
        Alle metingen van
        {{
          measurement.name
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Datum</th>
          <th scope="col" class="num">Waarde</th>
          <th scope="col" class="num">Verschil</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.date">
          <td>{{ formatDate(row.date) }}</td>
          <td class="num">{{ formatNumber(row.value) }} {{ measurement.unit }}</td>
          <td class="num muted">{{ row.delta === undefined ? '–' : formatDelta(row.delta) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.measurement-details {
  display: grid;
  gap: var(--space-4);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

th {
  text-align: left;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
  border-bottom: 1px solid var(--color-border);
  padding: var(--space-1) 0;
}

td {
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
}

.num {
  text-align: right;
}

.muted {
  color: var(--color-text-muted);
}
</style>
