import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import type { JourneyResponse } from '@/api/types'
import { latestChanges, measurementTrend, phaseProgress, upcomingEvents } from '@/lib/dashboard'
import { currentPhase } from '@/lib/derive'
import { formatDaysLeft, formatDelta } from '@/lib/format'

const journey = mock as JourneyResponse

describe('dashboard helpers', () => {
  it('returns the latest changes, newest first, without future changes', () => {
    const changes = latestChanges(journey, 3)
    expect(changes.map((c) => c.event.id)).toEqual(['e26', 'e25', 'e24'])
  })

  it('returns upcoming events, soonest first', () => {
    expect(upcomingEvents(journey, 2).map((e) => e.id)).toEqual(['e19', 'e20'])
  })

  it('calculates a measurement trend', () => {
    const weight = journey.measurements.find((m) => m.id === 'gewicht')
    const trend = weight ? measurementTrend(weight) : undefined
    expect(trend?.sinceStart).toBe(-5.5)
    expect(trend?.sincePrevious).toBe(0.5)
    expect(trend?.previous?.date).toBe('2026-10-09')
  })

  it('calculates progress through the current phase', () => {
    const phase = currentPhase(journey)
    const progress = phase ? phaseProgress(phase, journey.referenceDate) : 0
    expect(progress).toBeGreaterThan(0.74)
    expect(progress).toBeLessThan(0.76)
  })

  it('formats deadlines and deltas', () => {
    expect(formatDaysLeft(5)).toBe('over 5 dagen')
    expect(formatDaysLeft(1)).toBe('morgen')
    expect(formatDaysLeft(-2)).toBe('2 dagen verlopen')
    expect(formatDelta(-3)).toBe('−3')
    expect(formatDelta(2.5)).toBe('+2,5')
  })
})
