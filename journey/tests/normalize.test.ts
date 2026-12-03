import { describe, expect, it } from 'vitest'
import fixture from './fixtures/flow-journey.json'
import { normalizeJourney, unwrapFlowResponse } from '@/api/normalize'
import { validateJourney } from '@/api/validate'
import type { JourneyResponse } from '@/api/types'

/** The answer as Langflow wraps it: the journey as JSON text inside the chat message. */
function langflowEnvelope(journey: unknown, fenced = false): unknown {
  const json = JSON.stringify(journey)
  return {
    session_id: 'abc',
    outputs: [
      {
        inputs: { input_value: 'hello world!' },
        outputs: [{ results: { message: { text: fenced ? '```json\n' + json + '\n```' : json } } }],
      },
    ],
  }
}

describe('flow answer', () => {
  it('finds the journey directly, as JSON text, and inside a Langflow envelope', () => {
    expect(unwrapFlowResponse(fixture)?.client).toEqual(fixture.client)
    expect(unwrapFlowResponse(JSON.stringify(fixture))?.client).toEqual(fixture.client)
    expect(unwrapFlowResponse(langflowEnvelope(fixture))?.client).toEqual(fixture.client)
    expect(unwrapFlowResponse(langflowEnvelope(fixture, true))?.client).toEqual(fixture.client)
    expect(unwrapFlowResponse({ outputs: [{ text: 'Geen data' }] })).toBeUndefined()
  })

  it('satisfies the contract after normalizing, with empty care plan and family texts', () => {
    const journey = normalizeJourney(unwrapFlowResponse(langflowEnvelope(fixture))!)
    expect(validateJourney(journey)).toEqual([])

    const j = journey as unknown as JourneyResponse
    expect(j.carePlan.items).toEqual([])
    expect(j.client).not.toHaveProperty('family')
    expect(j.lifeStory.map((s) => s.id)).toEqual([
      'levensverhaal-1',
      'levensverhaal-2',
      'levensverhaal-3',
    ])
    expect(j.lifeStory[0]?.category).toBe('Werk')
  })

  it('fills the MDO lists the flow leaves out', () => {
    const j = normalizeJourney(fixture) as unknown as JourneyResponse
    const mdo = j.events[1]!.mdo!
    expect(mdo.participants[0]).toEqual({ name: 'P. Jansen', role: '' })
    expect(mdo.lifeStoryProposals).toEqual([])
    expect(mdo.topics[0]!.contributions).toEqual([])
    expect(mdo.topics[0]!.snomed).toEqual([])
    expect(mdo.topics[0]!.actions[0]).toEqual({
      description: 'Avondbelmoment inplannen',
      status: 'open',
    })
    expect(j.events[2]!.mdo!.topics[0]!.actions[1]!.status).toBe('open')
  })

  it('brings key points, attention points, abbreviations and meta to one shape', () => {
    const j = normalizeJourney(fixture) as unknown as JourneyResponse
    expect(j.keyPoints?.[0]).toEqual({ text: fixture.keyPoints[0] })
    expect(j.attentionPoints?.[1]).toEqual({ date: '2026-10-14', text: 'Diëtist inschakelen.' })
    expect(j.abbreviations?.map((a) => a.abbreviation)).toEqual(['ADL', 'EVV', 'MMSE'])
    expect(j.meta).toMatchObject({
      status: 'concept',
      demoData: true,
      notAvailable: fixture.meta.notAvailable,
    })
  })

  it('accepts other common shapes for the new fields', () => {
    const j = normalizeJourney({
      ...fixture,
      attentionPoints: { '2026-10-14': ['Wekelijks wegen.'] },
      abbreviations: { afkortingen: { ADL: 'Algemene dagelijkse levensverrichtingen' } },
      meta: { demoData: 'true', warnings: 'Let op' },
    }) as unknown as JourneyResponse
    expect(j.attentionPoints).toEqual([{ date: '2026-10-14', text: 'Wekelijks wegen.' }])
    expect(j.abbreviations).toEqual([
      { abbreviation: 'ADL', meaning: 'Algemene dagelijkse levensverrichtingen' },
    ])
    expect(j.meta).toEqual({
      notAvailable: [],
      warnings: ['Let op'],
      demoData: true,
      demoFields: [],
    })

    const pairs = normalizeJourney({
      ...fixture,
      abbreviations: ['Katz-ADL: ADL-index', ['EVV', 'Eerst verantwoordelijke']],
    }) as unknown as JourneyResponse
    expect(pairs.abbreviations).toEqual([
      { abbreviation: 'EVV', meaning: 'Eerst verantwoordelijke' },
      { abbreviation: 'Katz-ADL', meaning: 'ADL-index' },
    ])
  })
})
