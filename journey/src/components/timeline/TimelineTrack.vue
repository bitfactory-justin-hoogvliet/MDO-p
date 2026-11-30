<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { CarePlanItem, Domain, JourneyEvent, Phase } from '@/api/types'
import TimelineCarePlanMarker from '@/components/timeline/TimelineCarePlanMarker.vue'
import TimelineMarker from '@/components/timeline/TimelineMarker.vue'
import TimelinePhaseBand from '@/components/timeline/TimelinePhaseBand.vue'
import { formatDate } from '@/lib/format'
import { DOMAIN_LABELS } from '@/lib/labels'
import { createTimeScale, placeInLanes } from '@/lib/timeline'
import { useDetailStore } from '@/stores/detail'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  phases: Phase[]
  events: JourneyEvent[]
  referenceDate: string
  pxPerMonth: number
  /** Domains the user filters on; markers take the colour of the first matching one. */
  activeDomains: Domain[]
  /** Care-plan goals, shown in their own row at their evaluation date. */
  carePlanItems: CarePlanItem[]
}>()

const detail = useDetailStore()

const PADDING = 32
const LABEL_WIDTH = 176
const LANE_HEIGHT = 40
const YEARS_HEIGHT = 28
const BAND_HEIGHT = 52
const CARE_LANE_HEIGHT = 28

const scroller = ref<HTMLElement | null>(null)

const scale = computed(() => {
  const from = props.phases[0]?.from ?? props.referenceDate
  const to = props.phases.at(-1)?.to ?? props.referenceDate
  return createTimeScale(from, to, props.pxPerMonth)
})

const lanes = computed(() => placeInLanes(props.events, (e) => scale.value.x(e.date), LABEL_WIDTH))
const lanesHeight = computed(() => lanes.value.laneCount * LANE_HEIGHT + 12)
const careLanes = computed(() =>
  placeInLanes(props.carePlanItems, (i) => scale.value.x(i.evaluation.date), LABEL_WIDTH),
)
const careHeight = computed(() =>
  props.carePlanItems.length ? careLanes.value.laneCount * CARE_LANE_HEIGHT + 28 : 0,
)
const totalHeight = computed(
  () => YEARS_HEIGHT + lanesHeight.value + BAND_HEIGHT + careHeight.value,
)
const nowX = computed(() => scale.value.x(props.referenceDate))

function markerColor(event: JourneyEvent): string {
  const domain = event.domains.find((d) => props.activeDomains.includes(d)) ?? event.domains[0]
  return domain ? DOMAIN_LABELS[domain].color : 'var(--color-accent)'
}

/** Keep "Nu" in view: on first render and after zooming. */
function scrollToNow(): void {
  const el = scroller.value
  if (!el) return
  el.scrollTo({
    left: Math.max(0, PADDING + nowX.value - el.clientWidth * 0.6),
    behavior: 'instant',
  })
}

onMounted(scrollToNow)
watch(
  () => props.pxPerMonth,
  () => nextTick(scrollToNow),
)

const settings = useSettingsStore()
</script>

<template>
  <div
    ref="scroller"
    class="timeline-track"
    tabindex="0"
    aria-label="Tijdlijn, horizontaal scrollbaar"
  >
    <div
      class="canvas"
      :style="{ width: `${scale.width + PADDING * 2}px`, height: `${totalHeight}px` }"
    >
      <div class="inner" :style="{ left: `${PADDING}px` }">
        <!-- Year grid -->
        <div
          v-for="year in scale.years"
          :key="year.year"
          class="year"
          :style="{ left: `${year.x}px`, height: `${totalHeight}px` }"
        >
          <span>{{ year.year }}</span>
        </div>

        <!-- Events, stacked in lanes -->
        <ol class="lanes" :style="{ top: `${YEARS_HEIGHT}px`, height: `${lanesHeight}px` }">
          <li
            v-for="{ item, x, lane } in lanes.placed"
            :key="item.id"
            :style="{ left: `${x}px`, top: `${lane * LANE_HEIGHT + 6}px` }"
            class="lane-item"
          >
            <TimelineMarker
              :event="item"
              :color="markerColor(item)"
              :selected="detail.isOpen('event', item.id)"
              :stem-height="lanesHeight - lane * LANE_HEIGHT - 6 - 14"
              @select="detail.open({ kind: 'event', event: item })"
            />
          </li>
        </ol>

        <!-- Phases -->
        <ol class="bands" :style="{ top: `${YEARS_HEIGHT + lanesHeight}px` }">
          <li
            v-for="phase in phases"
            :key="phase.id"
            :style="{
              left: `${scale.x(phase.from)}px`,
              width: `${Math.max(2, scale.x(phase.to) - scale.x(phase.from))}px`,
            }"
          >
            <TimelinePhaseBand
              :phase="phase"
              :reference-date="referenceDate"
              :selected="detail.isOpen('phase', phase.id)"
              @select="detail.open({ kind: 'phase', phase })"
            />
          </li>
        </ol>

        <!-- Care-plan evaluations -->
        <div
          v-if="carePlanItems.length"
          class="care-row"
          :style="{
            top: `${YEARS_HEIGHT + lanesHeight + BAND_HEIGHT}px`,
            height: `${careHeight}px`,
          }"
        >
          <span class="care-row-label">{{ settings.wording.carePlanEvaluations }}</span>
          <ol>
            <li
              v-for="{ item, x, lane } in careLanes.placed"
              :key="item.id"
              :style="{ left: `${x}px`, top: `${lane * CARE_LANE_HEIGHT + 22}px` }"
            >
              <TimelineCarePlanMarker
                :item="item"
                :selected="detail.isOpen('carePlanItem', item.id)"
                @select="detail.open({ kind: 'carePlanItem', item })"
              />
            </li>
          </ol>
        </div>

        <!-- Reference date -->
        <div class="now" :style="{ left: `${nowX}px`, height: `${totalHeight}px` }">
          <span>Nu · {{ formatDate(referenceDate) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.timeline-track {
  overflow-x: auto;
  overflow-y: hidden;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
}

.canvas {
  position: relative;
}

.inner {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
}

.year {
  position: absolute;
  top: 0;
  border-left: 1px dashed var(--color-border);
  pointer-events: none;
}

.year span {
  position: absolute;
  top: 6px;
  left: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

ol {
  list-style: none;
  margin: 0;
  padding: 0;
}

.lanes {
  position: absolute;
  left: 0;
  right: 0;
}

.lane-item {
  position: absolute;
}

.lane-item:hover,
.lane-item:focus-within {
  z-index: 3;
}

.bands {
  position: absolute;
  left: 0;
  right: 0;
  height: 52px;
}

.bands li {
  position: absolute;
  top: 0;
  bottom: 8px;
}

.care-row {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px solid var(--color-border);
  background: color-mix(in srgb, var(--color-surface-muted) 70%, transparent);
}

.care-row-label {
  position: sticky;
  left: 0;
  display: inline-block;
  margin: 4px 0 0 4px;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.care-row li {
  position: absolute;
}

.care-row li:hover,
.care-row li:focus-within {
  z-index: 3;
}

.now {
  position: absolute;
  top: 0;
  border-left: 2px dashed var(--color-now);
  pointer-events: none;
  z-index: 4;
}

.now span {
  position: absolute;
  top: 4px;
  /* Label to the left of the line, so it never covers the next year's label. */
  right: 4px;
  white-space: nowrap;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #fff;
  background: var(--color-now);
  border-radius: 999px;
  padding: 1px 8px;
}
</style>
