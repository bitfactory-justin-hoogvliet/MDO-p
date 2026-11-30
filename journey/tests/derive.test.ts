import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import type { JourneyResponse } from '@/api/types'
import {
  changesByDomain,
  currentPhase,
  eventsByPhase,
  latestMdoEvent,
  lifeStoryByEvent,
  lifeStoryByPhase,
  nowIndex,
  phaseOf,
  phaseStatus,
  visibleMeasurements,
} from '@/lib/derive'
import { age, formatDate, formatPeriod } from '@/lib/format'

const journey = mock as JourneyResponse

describe('phases', () => {
  it('finds the current phase on the reference date', () => {
    expect(currentPhase(journey)?.title).toBe('Toenemende zorgbehoefte')
  })

  it('derives the status of each phase', () => {
    const statuses = journey.phases.map((p) => phaseStatus(p, journey.referenceDate))
    expect(statuses).toEqual(['afgerond', 'afgerond', 'afgerond', 'huidig', 'verwacht', 'verwacht'])
  })

  it('places every event in exactly one phase', () => {
    for (const event of journey.events) {
      const matches = journey.phases.filter((p) => phaseOf(event.date, [p]))
      expect(matches, event.title).toHaveLength(1)
    }
    const grouped = [...eventsByPhase(journey).values()].flat()
    expect(grouped).toHaveLength(journey.events.length)
  })
})

describe('changesByDomain', () => {
  const changes = changesByDomain(journey)

  it('takes the first "from" and the latest "to" per domain', () => {
    const behaviour = changes.find((c) => c.domain === 'gedrag')
    expect(behaviour?.from).toBe('Zelfstandig wonen met thuiszorg')
    expect(behaviour?.to).toBe('2 van de 7 nachten onrustig')
  })

  it('ignores changes that have not happened yet', () => {
    const medical = changes.find((c) => c.domain === 'medisch')
    expect(medical?.to).toBe('Diagnose vasculaire dementie')
  })
})

describe('lifeStoryByPhase', () => {
  it('assigns each life-story sentence to a phase', () => {
    const perPhase = lifeStoryByPhase(journey)
    expect(perPhase.get('p2')).toHaveLength(5)
    expect([...perPhase.values()].flat()).toHaveLength(journey.lifeStory.length)
  })
})

describe('format', () => {
  it('formats day and month precision dates', () => {
    expect(formatDate('2026-10-09')).toBe('9 okt 2026')
    expect(formatDate('2021-03')).toBe('mrt 2021')
    expect(formatPeriod('2023-05-15', '2023-10-31')).toBe('mei 2023 – okt 2023')
  })

  it('calculates age', () => {
    expect(age('1941-03-14', '2026-10-09')).toBe(85)
    expect(age('1941-10-10', '2026-10-09')).toBe(84)
  })
})

describe('book helpers', () => {
  it('finds the latest MDO and its proposals', () => {
    const mdo = latestMdoEvent(journey)
    expect(mdo?.id).toBe('e17')
    expect(mdo?.mdo?.lifeStoryProposals).toHaveLength(5)
  })

  it('places the "Nu" marker before the first future event', () => {
    const current = eventsByPhase(journey).get('p4') ?? []
    const index = nowIndex(current, journey.referenceDate)
    expect(current[index - 1]?.id).toBe('e26')
    expect(current[index]?.id).toBe('e19')
    expect(current[index]?.status).toBe('gepland')
  })

  it('hides clinical test scores in the family view', () => {
    expect(visibleMeasurements(journey, true).map((m) => m.id)).toEqual(['gewicht'])
    expect(visibleMeasurements(journey, false)).toHaveLength(3)
  })

  it('links life-story sentences to their event', () => {
    expect(
      lifeStoryByEvent(journey)
        .get('e06')
        ?.map((e) => e.id),
    ).toEqual(['ls03', 'ls04'])
  })
})
