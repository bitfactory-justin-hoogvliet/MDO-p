<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyEvent } from '@/api/types'
import { formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  event: JourneyEvent
  color: string
  selected: boolean
  /** Length of the line from the dot down to the axis. */
  stemHeight: number
}>()

const emit = defineEmits<{ select: [] }>()

const settings = useSettingsStore()

const label = computed(
  () =>
    `${formatDate(props.event.date)}: ${props.event.title} (${settings.wording.eventType[props.event.type]}, ${settings.wording.eventStatus[props.event.status].toLowerCase()})`,
)
</script>

<template>
  <div
    class="timeline-marker"
    :class="[event.status, { mdo: event.type === 'MDO', selected }]"
    :style="{ '--marker-color': color }"
  >
    <span class="stem" :style="{ height: `${stemHeight}px` }" aria-hidden="true" />
    <button
      type="button"
      :aria-label="label"
      :aria-pressed="selected"
      :title="label"
      @click="emit('select')"
    >
      <span class="dot" aria-hidden="true" />
      <span class="text" aria-hidden="true">
        <span class="date">{{ formatDate(event.date) }}</span>
        <span class="title">{{ event.title }}</span>
      </span>
    </button>
  </div>
</template>

<style scoped>
.timeline-marker {
  position: relative;
  width: max-content;
  /* The dot's centre sits exactly on the marker's x position. */
  transform: translateX(-7px);
}

.stem {
  position: absolute;
  left: 6px;
  top: 14px;
  width: 2px;
  background: color-mix(in srgb, var(--marker-color) 35%, transparent);
}

button {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  max-width: 168px;
  padding: 0 6px 0 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  border-radius: var(--radius-sm);
}

.dot {
  flex: none;
  width: 14px;
  height: 14px;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--marker-color);
  border: 2px solid var(--color-surface);
  box-shadow: 0 0 0 1px var(--marker-color);
}

.mdo .dot {
  border-radius: 2px;
  transform: rotate(45deg) scale(0.9);
}

.gepland .dot,
.verwacht .dot {
  background: var(--color-surface);
  border: 2px dashed var(--marker-color);
  box-shadow: none;
}

.text {
  display: grid;
  min-width: 0;
  line-height: 1.2;
}

.date {
  font-size: 0.6875rem;
  color: var(--color-text-muted);
}

.title {
  font-size: 0.8125rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.verwacht .title {
  color: var(--color-text-muted);
  font-style: italic;
}

button:hover .title {
  text-decoration: underline;
}

.selected button {
  background: var(--color-surface);
  box-shadow: 0 0 0 2px var(--marker-color);
  z-index: 2;
}
</style>
