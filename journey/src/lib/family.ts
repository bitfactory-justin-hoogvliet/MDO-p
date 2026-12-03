import type { JourneyResponse } from '@/api/types'

/** Replace an object's texts by its plain-language "family" texts, where those exist. */
function withFamily<T extends { family?: object }>(item: T): T {
  if (!item.family) return item
  const overrides = Object.fromEntries(
    Object.entries(item.family).filter(([, value]) => value !== undefined),
  )
  return { ...item, ...overrides }
}

/**
 * The journey as the family sees it: every text that has a plain-language version from the API
 * is swapped for it; everything else stays as it is. Applied once in JourneyPage, so all variants,
 * the preparation block and the side panel show the same family texts.
 */
export function toFamilyView(journey: JourneyResponse): JourneyResponse {
  return {
    ...journey,
    // Abbreviations are for professionals; the family view uses plain language instead.
    abbreviations: [],
    client: withFamily(journey.client),
    phases: journey.phases.map(withFamily),
    measurements: journey.measurements.map(withFamily),
    events: journey.events.map((event) => ({
      ...withFamily(event),
      changes: event.changes.map(withFamily),
      mdo: event.mdo && {
        ...event.mdo,
        participants: event.mdo.participants.map(withFamily),
        topics: event.mdo.topics.map((topic) => ({
          ...withFamily(topic),
          actions: topic.actions.map(withFamily),
        })),
      },
    })),
    carePlan: {
      ...journey.carePlan,
      items: journey.carePlan.items.map((item) => ({
        ...withFamily(item),
        interventions: item.interventions.map(withFamily),
        evaluation: withFamily(item.evaluation),
        origin: item.origin && withFamily(item.origin),
      })),
    },
  }
}
