<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import BookCarePlan from '@/components/book/BookCarePlan.vue'
import BookChapter from '@/components/book/BookChapter.vue'
import BookChapterNav from '@/components/book/BookChapterNav.vue'
import BookCover from '@/components/book/BookCover.vue'
import BookReview from '@/components/book/BookReview.vue'
import { carePlanByEvent } from '@/lib/carePlan'
import { changesByDomain, eventsByPhase, lifeStoryByEvent, visibleMeasurements } from '@/lib/derive'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()

const eventsPerPhase = computed(() => eventsByPhase(props.journey))
const lifeStory = computed(() => lifeStoryByEvent(props.journey))
const carePlan = computed(() => carePlanByEvent(props.journey))
const changes = computed(() => changesByDomain(props.journey))
const measurements = computed(() => visibleMeasurements(props.journey, settings.isFamily))
</script>

<template>
  <div class="book">
    <aside class="nav">
      <BookChapterNav :phases="journey.phases" :reference-date="journey.referenceDate" />
    </aside>

    <div class="pages">
      <BookCover :journey="journey" />
      <BookChapter
        v-for="(phase, index) in journey.phases"
        :key="phase.id"
        :phase="phase"
        :number="index + 1"
        :events="eventsPerPhase.get(phase.id) ?? []"
        :life-story-by-event="lifeStory"
        :care-plan-by-event="carePlan"
        :reference-date="journey.referenceDate"
      />
      <BookCarePlan :journey="journey" />
      <BookReview
        :changes="changes"
        :measurements="measurements"
        :reference-date="journey.referenceDate"
      />
    </div>
  </div>
</template>

<style scoped>
.book {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
}

.nav {
  position: sticky;
  top: var(--space-4);
}

.pages {
  max-width: 780px;
  min-width: 0;
}

@media (width < 900px) {
  .book {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }

  .nav {
    top: 0;
    z-index: 10;
  }
}
</style>
