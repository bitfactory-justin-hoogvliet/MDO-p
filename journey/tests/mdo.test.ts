import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import type { JourneyResponse } from '@/api/types'
import {
  carePlanByEvent,
  carePlanItemsFromEvent,
  currentGoals,
  goalsToEvaluate,
} from '@/lib/carePlan'
import {
  actionProgress,
  daysBetween,
  eventsSinceLastMdo,
  mdoActions,
  measurementsSinceLastMdo,
  nextMdoEvent,
  openActions,
} from '@/lib/mdo'

const journey = mock as JourneyResponse

describe('MDO preparation', () => {
  it('counts days between dates', () => {
    expect(daysBetween('2026-10-09', '2026-10-14')).toBe(5)
    expect(daysBetween('2026-10-22', '2026-10-16')).toBe(-6)
  })

  it('finds the next planned MDO', () => {
    expect(nextMdoEvent(journey)?.id).toBe('e19')
    expect(nextMdoEvent(journey)?.date).toBe('2026-10-23')
  })

  it('tracks the actions of the latest MDO, open ones first', () => {
    expect(actionProgress(journey)).toEqual({ done: 4, total: 6 })
    const actions = mdoActions(journey)
    expect(actions.slice(0, 2).map((a) => a.status)).toEqual(['open', 'open'])
    expect(actions[0]).toMatchObject({ owner: 'L. de Wit', daysLeft: -6 })
    expect(openActions(journey)).toHaveLength(2)
  })

  it('lists what happened since the latest MDO', () => {
    expect(eventsSinceLastMdo(journey).map((e) => e.id)).toEqual(['e18', 'e24', 'e25', 'e26'])
  })

  it('lists measurements with a new value since the latest MDO', () => {
    const since = measurementsSinceLastMdo(journey)
    expect(since.map((s) => s.measurement.id)).toEqual(['gewicht'])
    expect(since[0]?.before.value).toBe(58)
    expect(since[0]?.latest.value).toBe(58.5)
  })
})

describe('care plan', () => {
  it('lists current goals, adjusted first, achieved goals left out', () => {
    const goals = currentGoals(journey)
    expect(goals).toHaveLength(5)
    expect(goals[0]?.id).toBe('zp1')
    expect(goals.some((g) => g.status === 'behaald')).toBe(false)
  })

  it('lists the goals to evaluate at the next MDO', () => {
    expect(goalsToEvaluate(journey, '2026-10-23').map((g) => g.id)).toEqual(['zp1', 'zp2', 'zp3'])
  })

  it('links care-plan items to the MDO that created or changed them', () => {
    expect(carePlanItemsFromEvent(journey, 'e17')).toHaveLength(4)
    expect(carePlanItemsFromEvent(journey, 'e07').map((i) => i.id)).toEqual(['zp6'])
  })

  it('groups care-plan items by their originating event', () => {
    const byEvent = carePlanByEvent(journey)
    expect(byEvent.get('e17')?.map((i) => i.id)).toEqual(['zp1', 'zp2', 'zp3', 'zp4'])
    expect(byEvent.has('e11')).toBe(false)
  })
})
