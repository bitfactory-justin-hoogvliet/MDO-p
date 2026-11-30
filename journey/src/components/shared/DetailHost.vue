<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyEvent, JourneyResponse } from '@/api/types'
import ActionsDetails from '@/components/shared/ActionsDetails.vue'
import CarePlanItemCard from '@/components/shared/CarePlanItemCard.vue'
import CarePlanList from '@/components/shared/CarePlanList.vue'
import ChangeList from '@/components/shared/ChangeList.vue'
import ClientDetails from '@/components/shared/ClientDetails.vue'
import DetailPanel from '@/components/shared/DetailPanel.vue'
import EventDetails from '@/components/shared/EventDetails.vue'
import LifeStoryDetails from '@/components/shared/LifeStoryDetails.vue'
import MeasurementDetails from '@/components/shared/MeasurementDetails.vue'
import PhaseDetails from '@/components/shared/PhaseDetails.vue'
import { changesByDomain, eventsByPhase, lifeStoryByEvent } from '@/lib/derive'
import { formatDate, formatPeriod } from '@/lib/format'
import { CARE_PLAN_STATUS_LABELS, DOMAIN_LABELS } from '@/lib/labels'
import { useDetailStore } from '@/stores/detail'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const settings = useSettingsStore()

const detail = useDetailStore()

const lifeStory = computed(() => lifeStoryByEvent(props.journey))
const eventsPerPhase = computed(() => eventsByPhase(props.journey))
const changes = computed(() => changesByDomain(props.journey))
const eventsById = computed(() => new Map(props.journey.events.map((e) => [e.id, e])))

/** Eyebrow, title and a key that changes with the content (for focus handling). */
const panel = computed(() => {
  const d = detail.current
  if (!d) return null
  switch (d.kind) {
    case 'event':
      return {
        key: `event-${d.event.id}`,
        eyebrow: `${formatDate(d.event.date)} · ${settings.wording.eventType[d.event.type]} · ${settings.wording.eventStatus[d.event.status]}`,
        title: d.event.title,
      }
    case 'phase':
      return {
        key: `phase-${d.phase.id}`,
        eyebrow: `Fase · ${formatPeriod(d.phase.from, d.phase.to)}`,
        title: d.phase.title,
      }
    case 'measurement':
      return {
        key: `measurement-${d.measurement.id}`,
        eyebrow: `Meting · ${d.measurement.unit}`,
        title: d.measurement.name,
      }
    case 'carePlanItem':
      return {
        key: `care-plan-${d.item.id}`,
        eyebrow: `Zorgplan · ${DOMAIN_LABELS[d.item.domain].label} · ${CARE_PLAN_STATUS_LABELS[d.item.status]}`,
        title: d.item.problem,
      }
    case 'carePlan':
      return { key: 'care-plan', eyebrow: 'Zorgplan', title: props.journey.client.name }
    case 'client':
      return { key: 'client', eyebrow: 'Cliënt', title: props.journey.client.name }
    case 'changes':
      return { key: 'changes', eyebrow: 'Terugblik', title: 'Wat veranderde er sinds het begin?' }
    case 'actions':
      return { key: 'actions', eyebrow: settings.wording.Mdo, title: 'Acties en wat komt' }
    case 'lifeStory':
      return { key: 'life-story', eyebrow: 'Levensverhaal', title: props.journey.client.name }
  }
  return null
})

function openEvent(event: JourneyEvent): void {
  detail.open({ kind: 'event', event })
}
</script>

<template>
  <DetailPanel
    v-if="detail.current && panel"
    :eyebrow="panel.eyebrow"
    :title="panel.title"
    :content-key="panel.key"
    @close="detail.close()"
  >
    <EventDetails
      v-if="detail.current.kind === 'event'"
      :event="detail.current.event"
      :life-story="lifeStory.get(detail.current.event.id) ?? []"
    />
    <PhaseDetails
      v-else-if="detail.current.kind === 'phase'"
      :phase="detail.current.phase"
      :events="eventsPerPhase.get(detail.current.phase.id) ?? []"
      @select-event="openEvent"
    />
    <MeasurementDetails
      v-else-if="detail.current.kind === 'measurement'"
      :measurement="detail.current.measurement"
      :reference-date="journey.referenceDate"
    />
    <CarePlanItemCard
      v-else-if="detail.current.kind === 'carePlanItem'"
      :item="detail.current.item"
      :reference-date="journey.referenceDate"
      :origin-event="
        detail.current.item.origin ? eventsById.get(detail.current.item.origin.eventId) : undefined
      "
    />
    <CarePlanList v-else-if="detail.current.kind === 'carePlan'" :journey="journey" />
    <ClientDetails v-else-if="detail.current.kind === 'client'" :journey="journey" />
    <ChangeList v-else-if="detail.current.kind === 'changes'" :changes="changes" />
    <ActionsDetails
      v-else-if="detail.current.kind === 'actions'"
      :journey="journey"
      @select-event="openEvent"
    />
    <LifeStoryDetails v-else-if="detail.current.kind === 'lifeStory'" :journey="journey" />
  </DetailPanel>
</template>
