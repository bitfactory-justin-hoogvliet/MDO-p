<script setup lang="ts">
import { computed, watch, type Component } from 'vue'
import type { JourneyResponse } from '@/api/types'
import MdoPrep from '@/components/prep/MdoPrep.vue'
import DataReport from '@/components/shared/DataReport.vue'
import DetailHost from '@/components/shared/DetailHost.vue'
import JourneyHeader from '@/components/shared/JourneyHeader.vue'
import ReportNotes from '@/components/shared/ReportNotes.vue'
import VariantSwitcher from '@/components/shared/VariantSwitcher.vue'
import { toFamilyView } from '@/lib/family'
import { useDetailStore } from '@/stores/detail'
import { useSettingsStore, type Variant } from '@/stores/settings'
import BookView from '@/views/BookView.vue'
import DashboardView from '@/views/DashboardView.vue'
import TimelineView from '@/views/TimelineView.vue'

const props = defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()
const detail = useDetailStore()

/**
 * What everything below shows: in the family view, the plain-language texts from the API.
 * Derived in memory from the one loaded journey; switching audience never fetches again.
 */
const shown = computed(() => (settings.isFamily ? toFamilyView(props.journey) : props.journey))

// A detail belongs to one variant and one audience; close it when either changes.
watch(
  () => [settings.variant, settings.audience],
  () => detail.close(),
)

/** The single place where the chosen variant is mapped to its view. */
const views: Record<Variant, Component> = {
  boek: BookView,
  tijdlijn: TimelineView,
  dashboard: DashboardView,
}
</script>

<template>
  <div class="journey-page">
    <JourneyHeader :journey="shown" />
    <main class="journey-main">
      <!-- Fixed at the top of every variant: what is needed to prepare the next MDO. -->
      <MdoPrep :journey="shown" />
      <!-- Key points, attention points and abbreviations; marked when the source left them out. -->
      <ReportNotes :journey="shown" />
      <component :is="views[settings.variant]" :journey="shown" />
      <!-- At the bottom: what the AI did not fetch, what was empty and what could not be loaded. -->
      <DataReport :journey="shown" />
    </main>
    <VariantSwitcher />
    <DetailHost :journey="shown" />
  </div>
</template>

<style scoped>
.journey-page {
  min-height: 100vh;
}

.journey-main {
  max-width: var(--content-width);
  margin: 0 auto;
  /* Leave room at the bottom for the floating variant switcher. */
  padding: var(--space-5) var(--space-4) calc(var(--space-7) + var(--space-6));
}
</style>
