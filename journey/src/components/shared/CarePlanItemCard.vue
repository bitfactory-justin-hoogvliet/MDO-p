<script setup lang="ts">
import { computed } from 'vue'
import type { CarePlanItem, JourneyEvent } from '@/api/types'
import CarePlanStatusBadge from '@/components/shared/CarePlanStatusBadge.vue'
import DomainTag from '@/components/shared/DomainTag.vue'
import { formatDate, formatDaysLeft } from '@/lib/format'
import { CARE_PLAN_ORIGIN_LABELS } from '@/lib/labels'
import { daysBetween } from '@/lib/mdo'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  item: CarePlanItem
  referenceDate: string
  /** The MDO the item came from, to show its date. */
  originEvent?: JourneyEvent
}>()

const daysLeft = computed(() => daysBetween(props.referenceDate, props.item.evaluation.date))

const settings = useSettingsStore()
</script>

<template>
  <article class="care-plan-item" :class="item.status">
    <header>
      <DomainTag :domain="item.domain" />
      <CarePlanStatusBadge :status="item.status" />
      <span class="owner">{{ item.owner }}</span>
    </header>

    <h4>{{ item.problem }}</h4>

    <dl class="stip">
      <div class="part">
        <dt>
          <abbr v-if="settings.wording.showStipLetters" title="Specifieke probleemomschrijving"
            >S</abbr
          >
          {{ settings.wording.stip.S }}
        </dt>
        <dd>
          <p><span class="sub">Oorzaak:</span> {{ item.cause }}</p>
          <p v-if="item.signs.length" class="sub">Signalen:</p>
          <ul v-if="item.signs.length">
            <li v-for="sign in item.signs" :key="sign">{{ sign }}</li>
          </ul>
        </dd>
      </div>
      <div class="part goal">
        <dt>
          <abbr v-if="settings.wording.showStipLetters" title="Toetsbaar doel">T</abbr>
          {{ settings.wording.stip.T }}
        </dt>
        <dd>{{ item.goal }}</dd>
      </div>
      <div class="part">
        <dt>
          <abbr v-if="settings.wording.showStipLetters" title="Interventies">I</abbr>
          {{ settings.wording.stip.I }}
        </dt>
        <dd>
          <ul>
            <li v-for="intervention in item.interventions" :key="intervention.description">
              {{ intervention.description }}
              <span v-if="intervention.by || intervention.frequency" class="sub">
                · {{ [intervention.by, intervention.frequency].filter(Boolean).join(', ') }}
              </span>
            </li>
          </ul>
        </dd>
      </div>
      <div class="part">
        <dt>
          <abbr v-if="settings.wording.showStipLetters" title="Programmeren van de evaluatie"
            >P</abbr
          >
          {{ settings.wording.stip.P }}
        </dt>
        <dd>
          <p>
            <strong>{{ formatDate(item.evaluation.date) }}</strong>
            <span v-if="item.status !== 'behaald'" class="sub" :class="{ soon: daysLeft <= 7 }">
              · {{ formatDaysLeft(daysLeft) }}
            </span>
          </p>
          <p class="sub">{{ item.evaluation.criteria }}</p>
          <p v-if="item.evaluation.result" class="result">{{ item.evaluation.result }}</p>
        </dd>
      </div>
    </dl>

    <p v-if="item.origin" class="origin">
      {{ CARE_PLAN_ORIGIN_LABELS[item.origin.kind] }} in het {{ settings.wording.mdo }}
      <template v-if="originEvent">van {{ formatDate(originEvent.date) }}</template>
      <template v-if="item.origin.note">: {{ item.origin.note }}</template>
    </p>
  </article>
</template>

<style scoped>
.care-plan-item {
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-surface);
  padding: var(--space-3) var(--space-4);
  display: grid;
  gap: var(--space-2);
}

.care-plan-item.behaald {
  background: var(--color-surface-muted);
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.owner {
  margin-left: auto;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

h4 {
  font-size: 1.0625rem;
}

.stip {
  margin: 0;
  display: grid;
  gap: var(--space-2);
}

.part {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr);
  gap: var(--space-2);
  font-size: 0.875rem;
}

dt {
  font-weight: 600;
  color: var(--color-text-muted);
}

abbr {
  text-decoration: none;
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  margin-right: 4px;
  border-radius: 4px;
  background: var(--color-text);
  color: #fff;
  font-size: 0.6875rem;
}

dd {
  margin: 0;
}

dd p {
  margin: 0;
}

dd ul {
  margin: 2px 0 0;
  padding-left: var(--space-4);
}

.goal dd {
  font-weight: 600;
}

.sub {
  color: var(--color-text-muted);
}

.soon {
  color: var(--color-now);
  font-weight: 600;
}

.result {
  margin-top: var(--space-1);
  color: #2a7a34;
}

.origin {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--color-proposal);
  background: var(--color-proposal-soft);
  border-radius: var(--radius-sm);
  padding: var(--space-1) var(--space-2);
}

@media (width < 500px) {
  .part {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }
}
</style>
