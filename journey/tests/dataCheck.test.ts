import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import { checkJourneyData } from '@/lib/dataCheck'
import { validateJourney } from '@/api/validate'

describe('data check', () => {
  it('complete data: loads everything and reports nothing', () => {
    const { journey, issues } = checkJourneyData(mock)
    expect(issues).toEqual([])
    expect(journey.events).toHaveLength(mock.events.length)
  })

  it('leaves out broken items, loads the rest and says why', () => {
    const broken = {
      ...mock,
      phases: [{ ...mock.phases[0], careLevel: 9 }, ...mock.phases.slice(1)],
      measurements: [{ ...mock.measurements[0], values: [mock.measurements[0]!.values[0]] }],
    }
    const { journey, issues } = checkJourneyData(broken)
    expect(validateJourney(journey)).toEqual([])
    expect(journey.phases).toHaveLength(mock.phases.length - 1)
    expect(journey.measurements).toEqual([])
    expect(issues.map((i) => [i.path, i.label, i.fix])).toEqual([
      ['phases[0]', 'fases', 'Niet getoond.'],
      ['measurements[0]', 'metingen', 'Niet getoond.'],
    ])
    expect(issues[0]!.problem).toContain('careLevel')
  })

  it('removes a broken nested item without dropping its parent', () => {
    const events = structuredClone(mock.events)
    const withMdo = events.findIndex((e) => 'mdo' in e && e.mdo)
    const mdo = (events[withMdo] as { mdo: { topics: { actions: unknown[] }[] } }).mdo
    mdo.topics[0]!.actions.push({ description: 'x', status: 'misschien' })
    const { journey, issues } = checkJourneyData({ ...mock, events })
    expect(journey.events).toHaveLength(mock.events.length)
    expect(issues).toHaveLength(1)
    expect(issues[0]!.path).toMatch(/^events\[\d+\]\.mdo\.topics\[0\]\.actions\[\d+\]$/)
  })

  it('fills broken dates and drops links to events that are not there', () => {
    const { journey, issues } = checkJourneyData({
      ...mock,
      referenceDate: '',
      lifeStory: [{ ...mock.lifeStory[0], eventId: 'bestaat-niet' }],
    })
    expect(journey.referenceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(journey.lifeStory[0]).not.toHaveProperty('eventId')
    expect(issues.map((i) => i.path)).toEqual(['referenceDate', 'lifeStory[0]'])
  })

  it('still fails when there is no patient data at all', () => {
    expect(() => checkJourneyData({ outputs: [] }, 'De AI-flow')).toThrow('geen patiëntdata')
  })
})
