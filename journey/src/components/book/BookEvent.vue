<script setup lang="ts">
import type { CarePlanItem, JourneyEvent, LifeStoryEntry } from '@/api/types'
import ChangeArrow from '@/components/shared/ChangeArrow.vue'
import DomainTag from '@/components/shared/DomainTag.vue'
import MdoDetails from '@/components/shared/MdoDetails.vue'
import { formatDate } from '@/lib/format'
import { CARE_PLAN_ORIGIN_LABELS } from '@/lib/labels'
import { useDetailStore } from '@/stores/detail'
import { useSettingsStore } from '@/stores/settings'

defineProps<{
  event: JourneyEvent
  lifeStory: LifeStoryEntry[]
  /** Care-plan goals this event (an MDO) created or changed. */
  carePlanItems: CarePlanItem[]
}>()

const detail = useDetailStore()

const settings = useSettingsStore()
</script>

<template>
  <article
    :id="`gebeurtenis-${event.id}`"
    class="book-event"
    :class="[event.status, { mdo: event.type === 'MDO' }]"
  >
    <div class="when">
      <time :datetime="event.date">{{ formatDate(event.date) }}</time>
      <span class="type">{{ settings.wording.eventType[event.type] }}</span>
    </div>

    <div class="body">
      <p v-if="event.status !== 'gebeurd'" class="status">
        {{ settings.wording.eventStatus[event.status] }}
      </p>
      <h3>{{ event.title }}</h3>
      <p class="description">{{ event.description }}</p>

      <ul v-if="event.changes.length" class="changes" aria-label="Wat veranderde">
        <li v-for="change in event.changes" :key="change.from + change.to">
          <ChangeArrow :from="change.from" :to="change.to" />
        </li>
      </ul>

      <div v-if="event.decisions.length" class="decisions">
        <p class="label">Afgesproken</p>
        <ul>
          <li v-for="decision in event.decisions" :key="decision">{{ decision }}</li>
        </ul>
      </div>

      <blockquote v-if="lifeStory.length" class="life-story">
        <p class="label">Toegevoegd aan het levensverhaal</p>
        <p v-for="entry in lifeStory" :key="entry.id" class="sentence">{{ entry.text }}</p>
      </blockquote>

      <div v-if="carePlanItems.length" class="care-plan">
        <p class="label">In het zorgplan</p>
        <ul>
          <li v-for="item in carePlanItems" :key="item.id">
            <span class="origin">{{
              item.origin ? CARE_PLAN_ORIGIN_LABELS[item.origin.kind] : ''
            }}</span>
            <button type="button" @click="detail.open({ kind: 'carePlanItem', item })">
              {{ item.problem }}
            </button>
          </li>
        </ul>
      </div>

      <MdoDetails v-if="event.mdo" :mdo="event.mdo" />

      <footer>
        <span class="domains">
          <DomainTag v-for="domain in event.domains" :key="domain" :domain="domain" />
        </span>
        <span v-if="event.involved.length" class="involved">
          Betrokken: {{ event.involved.join(', ') }}
        </span>
      </footer>
    </div>
  </article>
</template>

<style scoped>
.book-event {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: var(--space-4);
  scroll-margin-top: var(--space-7);
}

.when {
  text-align: right;
  padding-top: 2px;
}

time {
  display: block;
  font-weight: 600;
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

.type {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.body {
  position: relative;
  border-left: 2px solid var(--color-border);
  padding: 0 0 var(--space-2) var(--space-4);
  display: grid;
  gap: var(--space-2);
}

.body::before {
  content: '';
  position: absolute;
  left: -7px;
  top: 6px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-surface);
  border: 2px solid var(--color-accent);
}

.mdo .body::before {
  border-radius: 2px;
  transform: rotate(45deg);
  background: var(--color-accent);
}

.gepland .body,
.verwacht .body {
  border-left-style: dashed;
}

.gepland .body::before,
.verwacht .body::before {
  border-style: dashed;
  border-color: var(--color-text-muted);
}

.verwacht {
  opacity: 0.8;
}

h3 {
  font-family: var(--font-serif);
  font-size: 1.1875rem;
  font-weight: 600;
}

.status {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.description {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.0625rem;
}

.changes {
  list-style: none;
  margin: 0;
  padding: var(--space-2) var(--space-3);
  background: var(--color-surface);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  font-size: 0.9375rem;
  display: grid;
  gap: var(--space-1);
}

.label {
  margin: 0 0 var(--space-1);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.decisions ul {
  margin: 0;
  padding-left: var(--space-4);
}

.care-plan ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-1);
}

.care-plan li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
  font-size: 0.9375rem;
}

.origin {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--color-accent);
  background: var(--color-accent-soft);
  border-radius: 4px;
  padding: 2px 6px;
}

.care-plan button {
  border: 0;
  background: transparent;
  padding: 0;
  font: inherit;
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.life-story {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border-left: 3px solid var(--color-proposal);
  background: var(--color-surface);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

.sentence {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
}

footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.domains {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.involved {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

@media (width < 600px) {
  .book-event {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
  }

  .when {
    text-align: left;
    padding-left: var(--space-4);
    display: flex;
    gap: var(--space-2);
    align-items: baseline;
  }
}
</style>
