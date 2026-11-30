<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type Plugin,
} from 'chart.js'
import type { Measurement } from '@/api/types'
import { formatDate, formatNumber, toTime } from '@/lib/format'

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Filler)

const props = withDefaults(
  defineProps<{
    measurement: Measurement
    /** Draws a dashed "Nu" line at this date. */
    referenceDate?: string
    /** Small version without axes, for tiles. */
    compact?: boolean
  }>(),
  { referenceDate: undefined, compact: false },
)

// Chart.js draws on canvas and cannot read CSS variables; these mirror the tokens in App.vue.
const ACCENT = '#2f5d8a'
const NOW = '#c2410c'
const GRID = '#ece8df'

type Point = { x: number; y: number }

const first = computed(() => props.measurement.values[0])
const last = computed(() => props.measurement.values.at(-1))

const chartData = computed<ChartData<'line', Point[]>>(() => ({
  datasets: [
    {
      data: props.measurement.values.map((v) => ({ x: toTime(v.date), y: v.value })),
      borderColor: ACCENT,
      backgroundColor: 'rgba(47, 93, 138, 0.08)',
      fill: true,
      tension: 0.25,
      borderWidth: 2,
      pointRadius: props.compact ? 0 : 3,
      pointHoverRadius: 5,
      pointBackgroundColor: ACCENT,
    },
  ],
}))

const options = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  interaction: { mode: 'nearest', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      displayColors: false,
      callbacks: {
        title: (items) => {
          const value = props.measurement.values[items[0]?.dataIndex ?? -1]
          return value ? formatDate(value.date) : ''
        },
        label: (item) => `${formatNumber(item.parsed.y ?? 0)} ${props.measurement.unit}`,
      },
    },
  },
  scales: {
    x: {
      type: 'linear',
      display: !props.compact,
      // From the first measurement up to "Nu" (or the last measurement, if later).
      min: first.value ? toTime(first.value.date) : undefined,
      max: Math.max(
        last.value ? toTime(last.value.date) : 0,
        props.referenceDate ? toTime(props.referenceDate) : 0,
      ),
      grid: { display: false },
      // One tick per year (1 January) inside the range.
      afterBuildTicks: (axis) => {
        const from = new Date(axis.min).getUTCFullYear() + 1
        const to = new Date(axis.max).getUTCFullYear()
        axis.ticks = Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => ({
          value: Date.UTC(from + i, 0, 1),
        }))
      },
      ticks: {
        callback: (value) => String(new Date(Number(value)).getUTCFullYear()),
        color: '#5b6670',
      },
    },
    y: {
      display: !props.compact,
      grace: '10%',
      grid: { color: GRID },
      border: { display: false },
      ticks: {
        maxTicksLimit: 4,
        callback: (value) => formatNumber(Number(value)),
        color: '#5b6670',
      },
    },
  },
}))

/** Vertical dashed line at the reference date. */
const nowLine: Plugin<'line'> = {
  id: 'nowLine',
  afterDatasetsDraw(chart) {
    if (!props.referenceDate) return
    const x = chart.scales.x?.getPixelForValue(toTime(props.referenceDate))
    const { top, bottom, left, right } = chart.chartArea
    if (x === undefined || x < left || x > right) return
    const ctx = chart.ctx
    ctx.save()
    ctx.strokeStyle = NOW
    ctx.setLineDash([4, 3])
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, top)
    ctx.lineTo(x, bottom)
    ctx.stroke()
    ctx.restore()
  },
}

const trend = computed(() => {
  if (!first.value || !last.value) return ''
  const unit = props.measurement.unit
  return `${formatNumber(first.value.value)} → ${formatNumber(last.value.value)} ${unit}`
})

const ariaLabel = computed(() =>
  first.value && last.value
    ? `${props.measurement.name}: van ${formatNumber(first.value.value)} op ${formatDate(first.value.date)} naar ${formatNumber(last.value.value)} ${props.measurement.unit} op ${formatDate(last.value.date)}.`
    : props.measurement.name,
)
</script>

<template>
  <figure class="measurement-chart" :class="{ compact }">
    <figcaption>
      <span class="name">{{ measurement.name }}</span>
      <span class="trend">{{ trend }}</span>
    </figcaption>
    <div class="canvas" role="img" :aria-label="ariaLabel">
      <Line :data="chartData" :options="options" :plugins="[nowLine]" />
    </div>
    <p v-if="!compact" class="explanation">{{ measurement.explanation }}</p>
  </figure>
</template>

<style scoped>
.measurement-chart {
  margin: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: var(--space-3) var(--space-4);
}

figcaption {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.name {
  font-weight: 600;
}

.trend {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.canvas {
  position: relative;
  height: 170px;
}

.compact .canvas {
  height: 56px;
}

.explanation {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  margin: var(--space-2) 0 0;
}
</style>
