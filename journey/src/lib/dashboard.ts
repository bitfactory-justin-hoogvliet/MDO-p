import type {
  Change,
  JourneyEvent,
  JourneyResponse,
  Measurement,
  MeasurementValue,
  Phase,
} from '@/api/types'
import { sortByDate } from './derive'
import { normalizeDate, toTime } from './format'

/** The most recent changes (newest first), from events that have happened. */
export function latestChanges(
  journey: JourneyResponse,
  limit: number,
): { event: JourneyEvent; change: Change }[] {
  return sortByDate(journey.events)
    .filter((e) => e.status === 'gebeurd')
    .flatMap((event) => event.changes.map((change) => ({ event, change })))
    .reverse()
    .slice(0, limit)
}

/** Planned and expected events, soonest first. */
export function upcomingEvents(journey: JourneyResponse, limit: number): JourneyEvent[] {
  const ref = normalizeDate(journey.referenceDate)
  return sortByDate(journey.events)
    .filter((e) => normalizeDate(e.date) > ref)
    .slice(0, limit)
}

export interface Trend {
  first: MeasurementValue
  last: MeasurementValue
  previous?: MeasurementValue
  sincePrevious?: number
  sinceStart: number
}

export function measurementTrend(measurement: Measurement): Trend | undefined {
  const values = sortByDate(measurement.values)
  const first = values[0]
  const last = values.at(-1)
  if (!first || !last) return undefined
  const previous = values.at(-2)
  return {
    first,
    last,
    previous,
    sincePrevious: previous ? last.value - previous.value : undefined,
    sinceStart: last.value - first.value,
  }
}

/** Share (0..1) of a phase that has passed on the reference date. */
export function phaseProgress(phase: Phase, referenceDate: string): number {
  const total = toTime(phase.to) - toTime(phase.from)
  if (total <= 0) return 1
  return Math.min(1, Math.max(0, (toTime(referenceDate) - toTime(phase.from)) / total))
}
