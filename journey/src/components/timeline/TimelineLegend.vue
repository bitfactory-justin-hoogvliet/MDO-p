<script setup lang="ts">
import type { CareLevel } from '@/api/types'
import { CARE_LEVEL_LABELS } from '@/lib/labels'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()

const LEVELS: CareLevel[] = [1, 2, 3, 4, 5]
</script>

<template>
  <dl class="timeline-legend">
    <div class="item">
      <dt><span class="shape dot" /></dt>
      <dd>Gebeurd</dd>
    </div>
    <div class="item">
      <dt><span class="shape dot future" /></dt>
      <dd>Gepland of verwacht</dd>
    </div>
    <div class="item">
      <dt><span class="shape diamond" /></dt>
      <dd>{{ settings.wording.Mdo }}</dd>
    </div>
    <div class="item">
      <dt><span class="shape flag" /></dt>
      <dd>{{ settings.wording.carePlanEvaluation }}</dd>
    </div>
    <div class="item">
      <dt><span class="shape hatch" /></dt>
      <dd>{{ settings.wording.expectedPhase }}</dd>
    </div>
    <div v-if="!settings.isFamily" class="item care">
      <dt class="visually-hidden">Zorgniveau</dt>
      <dd>
        Zorgniveau
        <span
          v-for="level in LEVELS"
          :key="level"
          class="swatch"
          :style="{ background: `var(--care-${level})` }"
          :title="`${level}: ${CARE_LEVEL_LABELS[level]}`"
        />
        licht → zwaar
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.timeline-legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  margin: 0;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

dt,
dd {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.shape {
  display: inline-block;
  width: 12px;
  height: 12px;
}

.dot {
  border-radius: 50%;
  background: var(--color-accent);
}

.dot.future {
  background: transparent;
  border: 2px dashed var(--color-accent);
}

.diamond {
  background: var(--color-accent);
  transform: rotate(45deg) scale(0.85);
  border-radius: 2px;
}

.flag {
  width: 11px;
  height: 11px;
  border: 2px solid var(--color-accent);
  border-radius: 2px;
}

.hatch {
  width: 22px;
  background: repeating-linear-gradient(-45deg, var(--care-4) 0 3px, #fff 3px 6px);
}

.swatch {
  width: 14px;
  height: 10px;
  border-radius: 2px;
}
</style>
