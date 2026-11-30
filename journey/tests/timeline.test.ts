import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import type { JourneyResponse } from '@/api/types'
import { filterEvents, usedDomains } from '@/lib/derive'
import { createTimeScale, placeInLanes } from '@/lib/timeline'

const journey = mock as JourneyResponse

describe('createTimeScale', () => {
  const scale = createTimeScale('2021-03-01', '2027-12-31', 30)

  it('maps dates to increasing positions', () => {
    expect(scale.x('2021-03-01')).toBe(0)
    expect(scale.x('2022-03-01')).toBeGreaterThan(scale.x('2021-03'))
    expect(scale.x('2027-12-31')).toBe(scale.width)
  })

  it('lists every 1 January inside the range', () => {
    expect(scale.years.map((y) => y.year)).toEqual([2022, 2023, 2024, 2025, 2026, 2027])
  })
})

describe('placeInLanes', () => {
  it('stacks overlapping labels and reuses free lanes', () => {
    const { placed, laneCount } = placeInLanes([0, 50, 130, 400], (x) => x, 120)
    expect(placed.map((p) => p.lane)).toEqual([0, 1, 0, 0])
    expect(laneCount).toBe(2)
  })
})

describe('filterEvents', () => {
  it('filters by domain and hides the future', () => {
    const all = filterEvents(journey.events, { domains: [], hideFuture: false })
    expect(all).toHaveLength(journey.events.length)

    const food = filterEvents(journey.events, { domains: ['voeding'], hideFuture: true })
    expect(food.map((e) => e.id)).toEqual(['e14', 'e17', 'e18'])
  })

  it('lists the domains that are used', () => {
    expect(usedDomains(journey)).toHaveLength(8)
  })
})
