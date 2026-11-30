import {
  DOMAINS,
  type Domain,
  type JourneyEvent,
  type JourneyResponse,
  type LifeStoryEntry,
  type Measurement,
  type Phase,
} from '@/api/types'
import { normalizeDate } from './format'

/** Derived, not part of the API: where a phase stands relative to the reference date. */
export type PhaseStatus = 'afgerond' | 'huidig' | 'verwacht'

export function phaseStatus(phase: Phase, referenceDate: string): PhaseStatus {
  const ref = normalizeDate(referenceDate)
  if (normalizeDate(phase.to) < ref) return 'afgerond'
  if (normalizeDate(phase.from) > ref) return 'verwacht'
  return 'huidig'
}

export function currentPhase(journey: JourneyResponse): Phase | undefined {
  return journey.phases.find((p) => phaseStatus(p, journey.referenceDate) === 'huidig')
}

/** The phase whose period contains the date, if any. */
export function phaseOf(date: string, phases: Phase[]): Phase | undefined {
  const d = normalizeDate(date)
  return phases.find((p) => d >= normalizeDate(p.from) && d <= normalizeDate(p.to))
}

export function sortByDate<T extends { date: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => normalizeDate(a.date).localeCompare(normalizeDate(b.date)))
}

/** Events grouped per phase id, sorted by date. Every phase has an entry (possibly empty). */
export function eventsByPhase(journey: JourneyResponse): Map<string, JourneyEvent[]> {
  const result = new Map<string, JourneyEvent[]>(journey.phases.map((p) => [p.id, []]))
  for (const event of sortByDate(journey.events)) {
    const phase = phaseOf(event.date, journey.phases)
    if (phase) result.get(phase.id)?.push(event)
  }
  return result
}

export interface DomainChange {
  domain: Domain
  /** The situation at the first recorded change. */
  from: string
  /** The situation after the most recent change. */
  to: string
  firstDate: string
  lastDate: string
  steps: { date: string; eventId: string; from: string; to: string }[]
}

/**
 * "What changed since the start?": per domain the first "from" and the latest "to".
 * Only events that have happened count. Ordered like DOMAINS.
 */
export function changesByDomain(journey: JourneyResponse): DomainChange[] {
  const steps = new Map<Domain, DomainChange['steps']>()
  for (const event of sortByDate(journey.events)) {
    if (event.status !== 'gebeurd') continue
    for (const change of event.changes) {
      const list = steps.get(change.domain) ?? []
      list.push({ date: event.date, eventId: event.id, from: change.from, to: change.to })
      steps.set(change.domain, list)
    }
  }

  return DOMAINS.flatMap((domain) => {
    const list = steps.get(domain)
    const first = list?.[0]
    const last = list?.at(-1)
    if (!list || !first || !last) return []
    return [
      {
        domain,
        from: first.from,
        to: last.to,
        firstDate: first.date,
        lastDate: last.date,
        steps: list,
      },
    ]
  })
}

/** Life-story sentences grouped by the phase in which they were added. */
export function lifeStoryByPhase(journey: JourneyResponse): Map<string, LifeStoryEntry[]> {
  const eventDate = new Map(journey.events.map((e) => [e.id, e.date]))
  const result = new Map<string, LifeStoryEntry[]>(journey.phases.map((p) => [p.id, []]))
  for (const entry of journey.lifeStory) {
    const date = entry.eventId ? eventDate.get(entry.eventId) : undefined
    const phase = date ? phaseOf(date, journey.phases) : undefined
    if (phase) result.get(phase.id)?.push(entry)
  }
  return result
}

/** Life-story sentences grouped by the event at which they were added. */
export function lifeStoryByEvent(journey: JourneyResponse): Map<string, LifeStoryEntry[]> {
  const result = new Map<string, LifeStoryEntry[]>()
  for (const entry of journey.lifeStory) {
    if (!entry.eventId) continue
    result.set(entry.eventId, [...(result.get(entry.eventId) ?? []), entry])
  }
  return result
}

/** The most recent event that has MDO details, if any. */
export function latestMdoEvent(journey: JourneyResponse): JourneyEvent | undefined {
  return sortByDate(journey.events)
    .filter((e) => e.mdo && e.status === 'gebeurd')
    .at(-1)
}

/** Index in a date-sorted event list where the "Nu" marker belongs (before the first future event). */
export function nowIndex(events: JourneyEvent[], referenceDate: string): number {
  const ref = normalizeDate(referenceDate)
  const index = events.findIndex((e) => normalizeDate(e.date) > ref)
  return index === -1 ? events.length : index
}

/**
 * Measurements shown in the family view: clinical test scores (MMSE, Katz-ADL) are left out.
 * Keyed on measurement id, which the API keeps stable.
 */
export const FAMILY_MEASUREMENT_IDS = ['gewicht']

export function visibleMeasurements(journey: JourneyResponse, isFamily: boolean): Measurement[] {
  return isFamily
    ? journey.measurements.filter((m) => FAMILY_MEASUREMENT_IDS.includes(m.id))
    : journey.measurements
}

export interface EventFilter {
  /** Only events with at least one of these domains; empty = all domains. */
  domains: Domain[]
  /** Leave out planned and expected events. */
  hideFuture: boolean
}

export function filterEvents(events: JourneyEvent[], filter: EventFilter): JourneyEvent[] {
  return events.filter(
    (e) =>
      (!filter.hideFuture || e.status === 'gebeurd') &&
      (filter.domains.length === 0 || e.domains.some((d) => filter.domains.includes(d))),
  )
}

/** Domains that occur in at least one event, in DOMAINS order. */
export function usedDomains(journey: JourneyResponse): Domain[] {
  return DOMAINS.filter((d) => journey.events.some((e) => e.domains.includes(d)))
}
