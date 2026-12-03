<script setup lang="ts">
import { useJourneyStore } from '@/stores/journey'
import MissingData from '@/components/shared/MissingData.vue'
import { computed, useId } from 'vue'
import type { JourneyResponse } from '@/api/types'
import PrepCarePlan from '@/components/prep/PrepCarePlan.vue'
import PrepLastMdo from '@/components/prep/PrepLastMdo.vue'
import PrepLifeStory from '@/components/prep/PrepLifeStory.vue'
import PrepSinceMdo from '@/components/prep/PrepSinceMdo.vue'
import { latestMdoEvent } from '@/lib/derive'
import { formatDate, formatDaysLeft } from '@/lib/format'
import { daysBetween, nextMdoEvent } from '@/lib/mdo'
import { useDetailStore } from '@/stores/detail'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()
const detail = useDetailStore()
const contentId = useId()

const lastMdo = computed(() => latestMdoEvent(props.journey))
const nextMdo = computed(() => nextMdoEvent(props.journey))
const daysToNext = computed(() =>
  nextMdo.value ? daysBetween(props.journey.referenceDate, nextMdo.value.date) : undefined,
)

const journeyStore = useJourneyStore()
</script>

<template>
  <section
    class="mdo-prep"
    :class="{ collapsed: !settings.prepOpen }"
    :aria-label="settings.wording.prepTitle"
  >
    <header>
      <div class="heading">
        <p class="eyebrow">{{ settings.wording.prepTitle }}</p>
        <h2 v-if="nextMdo">
          Volgende {{ settings.wording.mdo }} {{ formatDate(nextMdo.date) }}
          <span v-if="daysToNext !== undefined" class="when">{{ formatDaysLeft(daysToNext) }}</span>
        </h2>
        <h2 v-else>Geen {{ settings.wording.mdo }} gepland</h2>
        <p class="sub">
          <template v-if="lastMdo"
            >Laatste {{ settings.wording.mdo }} {{ formatDate(lastMdo.date) }} ·
          </template>
          zorgplan bijgewerkt
          <template v-if="journeyStore.fieldStatus('carePlan.updatedOn') === 'gevuld'">
            {{ formatDate(journey.carePlan.updatedOn) }}
          </template>
          <MissingData v-else :status="journeyStore.fieldStatus('carePlan.updatedOn')" />
        </p>
      </div>
      <button
        type="button"
        class="toggle"
        :aria-expanded="settings.prepOpen"
        :aria-controls="contentId"
        @click="settings.prepOpen = !settings.prepOpen"
      >
        {{ settings.prepOpen ? 'Inklappen' : 'Uitklappen' }}
      </button>
    </header>

    <div v-show="settings.prepOpen" :id="contentId" class="columns">
      <PrepLastMdo
        :event="lastMdo"
        @open="lastMdo && detail.open({ kind: 'event', event: lastMdo })"
      />
      <PrepSinceMdo
        :journey="journey"
        @open="detail.open({ kind: 'actions' })"
        @select-event="detail.open({ kind: 'event', event: $event })"
      />
      <PrepCarePlan
        :journey="journey"
        :until="nextMdo?.date ?? journey.referenceDate"
        @open="detail.open({ kind: 'carePlan' })"
        @select-item="detail.open({ kind: 'carePlanItem', item: $event })"
      />
      <PrepLifeStory :journey="journey" @open="detail.open({ kind: 'lifeStory' })" />
    </div>
  </section>
</template>

<style scoped>
.mdo-prep {
  background: var(--color-accent-soft);
  border: 1px solid color-mix(in srgb, var(--color-accent) 25%, transparent);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  margin-bottom: var(--space-5);
}

header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.collapsed header {
  margin-bottom: 0;
}

.eyebrow {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-accent);
}

h2 {
  font-family: var(--font-serif);
  font-size: 1.375rem;
  font-weight: 500;
}

.when {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 700;
  color: #fff;
  background: var(--color-now);
  border-radius: 999px;
  padding: 2px 8px;
  margin-left: var(--space-2);
  vertical-align: middle;
}

.sub {
  margin: 2px 0 0;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.toggle {
  border: 1px solid color-mix(in srgb, var(--color-accent) 30%, transparent);
  background: var(--color-surface);
  border-radius: var(--radius-sm);
  padding: 4px 12px;
  font-size: 0.8125rem;
  color: var(--color-accent);
  cursor: pointer;
}

.columns {
  display: grid;
  /* 4 columns on wide screens, 2 on medium, 1 on narrow: never an orphaned column. */
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-3);
  align-items: stretch;
}

@media (width < 1100px) {
  .columns {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (width < 640px) {
  .columns {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
