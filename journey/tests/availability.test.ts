import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import fixture from './fixtures/flow-journey.json'
import { checkJourneyData } from '@/lib/dataCheck'
import {
  computeAvailability,
  fieldLabel,
  fieldStatus,
  missingFields,
  valueStatus,
} from '@/lib/availability'

const parseJourney = (body: unknown) => checkJourneyData(body).journey

describe('availability', () => {
  it('demo data: every field is filled and nothing is missing', () => {
    const journey = parseJourney(mock)
    expect(missingFields(journey)).toEqual({ empty: [], notFetched: [] })
    expect(Object.values(journey.availability ?? {}).every((s) => s === 'gevuld')).toBe(true)
  })

  it('flow answer: tells empty fields from fields that were not fetched', () => {
    const status = computeAvailability(fixture)
    expect(status['client.name']).toBe('gevuld')
    expect(status['carePlan.items']).toBe('leeg')
    expect(status.family).toBe('leeg')
    expect(status['events[].mdo.lifeStoryProposals']).toBe('niet-opgehaald')
    expect(status['events[].mdo.topics[].actions']).toBe('gevuld')
    expect(status.keyPoints).toBe('gevuld')
  })

  it('a field missing from the answer is "not fetched", and the journey still loads', () => {
    // Leave out keyPoints and client.recordNumber, as an answer without those fields would.
    const answer = JSON.parse(
      JSON.stringify({
        ...fixture,
        keyPoints: undefined,
        client: { ...fixture.client, ward: '', recordNumber: undefined },
        meta: { ...fixture.meta, notAvailable: ['Zorgplandoelen'] },
      }),
    ) as unknown
    const journey = parseJourney(answer)
    const missing = missingFields(journey)
    expect(missing.notFetched.map((f) => f.label)).toEqual(
      expect.arrayContaining(['kernpunten', 'dossiernummer', 'voorstellen levensverhaal']),
    )
    expect(missing.empty.map((f) => f.label)).toEqual(
      expect.arrayContaining(['afdeling', 'teksten voor familie']),
    )
    // Reported by the source as not available: listed once, under "not fetched".
    expect(missing.notFetched.map((f) => f.label)).toContain('zorgplandoelen')
    expect(missing.empty.map((f) => f.label)).not.toContain('zorgplandoelen')
    expect(journey.client.ward).toBe('')
    expect(journey.keyPoints).toEqual([])
  })

  it('adds what the source itself reports as not available, without duplicates', () => {
    const journey = parseJourney(fixture)
    const labels = missingFields(journey).notFetched.map((f) => f.label.toLowerCase())
    expect(labels).toContain('teksten voor familie')
    expect(labels.filter((l) => l === 'teksten voor familie')).toHaveLength(1)
  })

  it('marks a single empty value as empty, or not fetched when the API never sends it', () => {
    const journey = parseJourney(fixture)
    expect(valueStatus(journey, 'events[].decisions', [])).toBe('leeg')
    expect(valueStatus(journey, 'events[].mdo.lifeStoryProposals', [])).toBe('niet-opgehaald')
    expect(valueStatus(journey, 'events[].decisions', ['x'])).toBe('gevuld')
  })

  it('names field paths in plain Dutch', () => {
    expect(fieldLabel('events[3].domains')).toBe('onderwerpen')
    expect(fieldLabel('client.birthDate')).toBe('geboortedatum')
    expect(fieldLabel('iets.anders')).toBe('iets.anders')
  })
})

describe('availability and meta.notAvailable', () => {
  it('a field the source reports as not available counts as not fetched everywhere', () => {
    const journey = parseJourney(fixture)
    expect(fieldStatus(journey, 'carePlan.items')).toBe('niet-opgehaald')
    expect(fieldStatus(journey, 'family')).toBe('niet-opgehaald')
    expect(valueStatus(journey, 'carePlan.items', [])).toBe('niet-opgehaald')
  })
})

describe('meta.notAvailable with field paths, as the API sends it', () => {
  const journey = parseJourney({
    ...fixture,
    abbreviations: [],
    meta: {
      ...fixture.meta,
      notAvailable: [
        'client.birthDate',
        'client.ward',
        'phases',
        'carePlan',
        'events[].domains',
        'events[].mdo.participants',
        'events[].mdo.topics[].contributions',
        'events[].mdo.topics[].transcriptRange',
        'family',
      ],
      demoFields: [
        'client.birthDate',
        'client.ward',
        'phases',
        'events[].domains',
        'events[].mdo.participants',
      ],
    },
  })
  const { empty, notFetched } = missingFields(journey)
  const labels = notFetched.map((f) => f.label)

  it('shows readable names instead of paths', () => {
    expect(labels).toEqual(
      expect.arrayContaining(['zorgplan', 'inbreng per MDO-onderwerp', 'transcriptfragmenten']),
    )
    expect(labels.some((l) => l.includes('[]') || l.includes('.'))).toBe(false)
  })

  it('leaves out fields filled with demo values: those are on screen', () => {
    expect(labels).not.toContain('geboortedatum')
    expect(labels).not.toContain('afdeling')
    expect(labels).not.toContain('fases')
    expect(labels).not.toContain('onderwerpen')
  })

  it('lists each field once and covers the fields under a reported path', () => {
    expect(labels.filter((l) => l === 'teksten voor familie')).toHaveLength(1)
    expect(empty.map((f) => f.label)).not.toContain('zorgplandoelen')
    expect(fieldStatus(journey, 'carePlan.items')).toBe('niet-opgehaald')
    expect(empty.map((f) => f.label)).toContain('afkortingen')
  })
})
