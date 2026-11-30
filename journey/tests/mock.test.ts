import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import { validateJourney } from '@/api/validate'
import { normalizeDate } from '@/lib/format'

describe('mock journey.json', () => {
  it('satisfies the API contract', () => {
    expect(validateJourney(mock)).toEqual([])
  })

  it('marks events after the reference date as planned or expected', () => {
    const wrong = mock.events.filter((e) => {
      const inFuture = normalizeDate(e.date) > mock.referenceDate
      return inFuture === (e.status === 'gebeurd')
    })
    expect(wrong.map((e) => e.id)).toEqual([])
  })

  it('reports contract problems in plain language', () => {
    const broken = { ...mock, phases: [{ ...mock.phases[0], careLevel: 9 }] }
    expect(validateJourney(broken)).toContain('phases[0]: "careLevel" moet 1 tot en met 5 zijn.')
  })
})
