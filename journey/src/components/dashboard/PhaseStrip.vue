<script setup lang="ts">
import { computed } from 'vue'
import type { Phase } from '@/api/types'
import { phaseStatus } from '@/lib/derive'
import { toTime } from '@/lib/format'

const props = defineProps<{ phases: Phase[]; referenceDate: string }>()

const emit = defineEmits<{ select: [phase: Phase] }>()

const start = computed(() => toTime(props.phases[0]?.from ?? props.referenceDate))
const end = computed(() => toTime(props.phases.at(-1)?.to ?? props.referenceDate))
const share = (from: string, to: string) =>
  ((toTime(to) - toTime(from)) / (end.value - start.value)) * 100
const nowAt = computed(
  () => ((toTime(props.referenceDate) - start.value) / (end.value - start.value)) * 100,
)
</script>

<template>
  <div class="phase-strip">
    <ol>
      <li
        v-for="(phase, index) in phases"
        :key="phase.id"
        :style="{ width: `${share(phase.from, phase.to)}%` }"
      >
        <button
          type="button"
          :class="phaseStatus(phase, referenceDate)"
          :style="{ '--band-color': `var(--care-${phase.careLevel})` }"
          :title="phase.title"
          :aria-label="`Fase ${index + 1}: ${phase.title}`"
          @click="emit('select', phase)"
        >
          {{ index + 1 }}
        </button>
      </li>
    </ol>
    <span class="now" :style="{ left: `${nowAt}%` }" aria-hidden="true" />
  </div>
</template>

<style scoped>
.phase-strip {
  position: relative;
  padding-top: 6px;
}

ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  height: 22px;
  border-radius: 6px;
  overflow: hidden;
}

li {
  min-width: 14px;
}

button {
  width: 100%;
  height: 100%;
  border: 0;
  border-right: 2px solid var(--color-surface);
  background: var(--band-color);
  font-size: 0.6875rem;
  font-weight: 600;
  color: rgb(31 41 51 / 70%);
  cursor: pointer;
}

button.afgerond {
  opacity: 0.55;
}

button.verwacht {
  background: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--band-color) 55%, white) 0 4px,
    color-mix(in srgb, var(--band-color) 25%, white) 4px 8px
  );
}

button:hover {
  box-shadow: inset 0 0 0 2px var(--color-text);
}

.now {
  position: absolute;
  top: 0;
  bottom: -4px;
  width: 2px;
  margin-left: -1px;
  background: var(--color-now);
}
</style>
