import type { CarePlanItem, CarePlanStatus, JourneyResponse } from '@/api/types'
import { normalizeDate } from './format'

const STATUS_ORDER: Record<CarePlanStatus, number> = { bijgesteld: 0, actief: 1, behaald: 2 }

/** Current goals first (adjusted, then active, soonest evaluation first), achieved goals last. */
export function sortCarePlan(items: CarePlanItem[]): CarePlanItem[] {
  return [...items].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      normalizeDate(a.evaluation.date).localeCompare(normalizeDate(b.evaluation.date)),
  )
}

export function currentGoals(journey: JourneyResponse): CarePlanItem[] {
  return sortCarePlan(journey.carePlan.items.filter((i) => i.status !== 'behaald'))
}

/** Current goals whose evaluation is due on or before the given date (e.g. the next MDO). */
export function goalsToEvaluate(journey: JourneyResponse, until: string): CarePlanItem[] {
  const limit = normalizeDate(until)
  return currentGoals(journey).filter((i) => normalizeDate(i.evaluation.date) <= limit)
}

/** Care-plan items that an event (an MDO) created or changed. */
export function carePlanItemsFromEvent(journey: JourneyResponse, eventId: string): CarePlanItem[] {
  return journey.carePlan.items.filter((i) => i.origin?.eventId === eventId)
}

/** Care-plan items grouped by the event (MDO) that created or changed them. */
export function carePlanByEvent(journey: JourneyResponse): Map<string, CarePlanItem[]> {
  const result = new Map<string, CarePlanItem[]>()
  for (const item of journey.carePlan.items) {
    if (!item.origin) continue
    result.set(item.origin.eventId, [...(result.get(item.origin.eventId) ?? []), item])
  }
  return result
}
