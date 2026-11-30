import type { JourneyEvent, JourneyResponse, Measurement, MdoAction } from '@/api/types'
import { latestMdoEvent, sortByDate } from './derive'
import { normalizeDate, toTime } from './format'

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Whole days from one date to another (negative when `to` lies before `from`). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toTime(to) - toTime(from)) / MS_PER_DAY)
}

/** The first planned MDO after the reference date. */
export function nextMdoEvent(journey: JourneyResponse): JourneyEvent | undefined {
  const ref = normalizeDate(journey.referenceDate)
  return sortByDate(journey.events).find((e) => e.type === 'MDO' && normalizeDate(e.date) > ref)
}

export interface TrackedAction extends MdoAction {
  topic: string
  /** Days from the reference date to the deadline; negative when overdue. */
  daysLeft?: number
}

/**
 * All actions from the latest MDO: open ones first (soonest deadline first, without deadline last),
 * then completed ones.
 */
export function mdoActions(journey: JourneyResponse): TrackedAction[] {
  const mdo = latestMdoEvent(journey)?.mdo
  if (!mdo) return []
  const actions = mdo.topics.flatMap((topic) =>
    topic.actions.map((action) => ({
      ...action,
      topic: topic.title,
      daysLeft: action.deadline ? daysBetween(journey.referenceDate, action.deadline) : undefined,
    })),
  )
  const rank = (a: TrackedAction) => (a.status === 'afgerond' ? 1e6 : 0) + (a.daysLeft ?? 1e5)
  return actions.sort((a, b) => rank(a) - rank(b))
}

export function openActions(journey: JourneyResponse): TrackedAction[] {
  return mdoActions(journey).filter((a) => a.status === 'open')
}

export function actionProgress(journey: JourneyResponse): { done: number; total: number } {
  const actions = mdoActions(journey)
  return { done: actions.filter((a) => a.status === 'afgerond').length, total: actions.length }
}

/** Events that happened after the latest MDO, up to the reference date (oldest first). */
export function eventsSinceLastMdo(journey: JourneyResponse): JourneyEvent[] {
  const mdo = latestMdoEvent(journey)
  if (!mdo) return []
  const from = normalizeDate(mdo.date)
  const ref = normalizeDate(journey.referenceDate)
  return sortByDate(journey.events).filter((e) => {
    const d = normalizeDate(e.date)
    return e.status === 'gebeurd' && d > from && d <= ref
  })
}

export interface MeasurementSince {
  measurement: Measurement
  /** Last value on or before the MDO. */
  before: { date: string; value: number }
  /** Most recent value after the MDO. */
  latest: { date: string; value: number }
}

/** Measurements that have a new value since the latest MDO. */
export function measurementsSinceLastMdo(journey: JourneyResponse): MeasurementSince[] {
  const mdo = latestMdoEvent(journey)
  if (!mdo) return []
  const from = normalizeDate(mdo.date)
  return journey.measurements.flatMap((measurement) => {
    const values = sortByDate(measurement.values)
    const before = values.filter((v) => normalizeDate(v.date) <= from).at(-1)
    const latest = values.at(-1)
    if (!before || !latest || normalizeDate(latest.date) <= from) return []
    return [{ measurement, before, latest }]
  })
}
