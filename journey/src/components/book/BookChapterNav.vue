<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Phase } from '@/api/types'
import { phaseStatus } from '@/lib/derive'
import { formatPeriod } from '@/lib/format'

const props = defineProps<{ phases: Phase[]; referenceDate: string }>()

const CARE_PLAN_ID = 'zorgplan'
const REVIEW_ID = 'terugblik'
const active = ref<string>('')

let observer: IntersectionObserver | undefined

// Highlight the chapter that is currently being read.
onMounted(() => {
  const ids = [...props.phases.map((p) => `hoofdstuk-${p.id}`), CARE_PLAN_ID, REVIEW_ID]
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting)
      const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (top) active.value = top.target.id
    },
    { rootMargin: '-20% 0px -60% 0px' },
  )
  for (const id of ids) {
    const el = document.getElementById(id)
    if (el) observer.observe(el)
  }
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <nav class="chapter-nav" aria-label="Hoofdstukken">
    <p class="heading">Inhoud</p>
    <ol>
      <li v-for="(phase, index) in phases" :key="phase.id">
        <a
          :href="`#hoofdstuk-${phase.id}`"
          :class="[
            phaseStatus(phase, referenceDate),
            { active: active === `hoofdstuk-${phase.id}` },
          ]"
          :aria-current="active === `hoofdstuk-${phase.id}` ? 'location' : undefined"
        >
          <span class="number">{{ index + 1 }}</span>
          <span class="text">
            <span class="title">{{ phase.title }}</span>
            <span class="period">{{ formatPeriod(phase.from, phase.to) }}</span>
          </span>
          <span v-if="phaseStatus(phase, referenceDate) === 'huidig'" class="now">Nu</span>
        </a>
      </li>
      <li>
        <a
          :href="`#${CARE_PLAN_ID}`"
          :class="{ active: active === CARE_PLAN_ID }"
          :aria-current="active === CARE_PLAN_ID ? 'location' : undefined"
        >
          <span class="number">✎</span>
          <span class="text"><span class="title">Zorgplan</span></span>
        </a>
      </li>
      <li>
        <a
          :href="`#${REVIEW_ID}`"
          :class="{ active: active === REVIEW_ID }"
          :aria-current="active === REVIEW_ID ? 'location' : undefined"
        >
          <span class="number">↺</span>
          <span class="text"><span class="title">Terugblik</span></span>
        </a>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.heading {
  margin: 0 0 var(--space-2);
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 2px;
}

a {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  text-decoration: none;
  font-size: 0.875rem;
}

a:hover {
  background: var(--color-surface);
}

a.active {
  background: var(--color-surface);
  box-shadow: var(--shadow);
}

a.verwacht {
  color: var(--color-text-muted);
}

.number {
  flex: none;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 0.75rem;
  background: var(--color-border);
}

.huidig .number {
  background: var(--color-now);
  color: #fff;
}

.verwacht .number {
  background: transparent;
  border: 1px dashed var(--color-text-muted);
}

.text {
  display: grid;
  flex: 1;
}

.period {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.now {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--color-now);
}

/* Narrow screens: a horizontal strip of chapter numbers. */
@media (width < 900px) {
  .chapter-nav {
    background: var(--color-bg);
    padding: var(--space-2) 0;
    margin: 0 calc(var(--space-4) * -1);
    padding-inline: var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  .heading,
  .period,
  .now {
    display: none;
  }

  ol {
    display: flex;
    overflow-x: auto;
    gap: var(--space-1);
    scrollbar-width: none;
  }

  a {
    white-space: nowrap;
    align-items: center;
  }

  a:not(.active) .title {
    display: none;
  }
}
</style>
