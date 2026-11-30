import { describe, expect, it } from 'vitest'
import mock from '../public/mock/journey.json'
import type { JourneyResponse } from '@/api/types'
import { validateJourney } from '@/api/validate'
import { FAMILY_MEASUREMENT_IDS } from '@/lib/derive'
import { toFamilyView } from '@/lib/family'
import { WORDING } from '@/lib/wording'

const journey = mock as JourneyResponse

/** Medical or organisational jargon that the family should not see. */
const JARGON = [
  /\bMDO\b/,
  /\bADL\b/,
  /vasculair/i,
  /hypertensie/i,
  /desoriënt/i,
  /geriater/i,
  /\bWlz\b/i,
  /palliatie/i,
  /advance care/i,
  /artrose/i,
  /mobilisatie/i,
  /\btransfers?\b/i,
  /CT-scan/i,
  /neuropsycholog/i,
  /Katz/i,
  /casemanager/i,
  /ouderengeneeskunde/i,
  /cognitie/i,
  /somatiek/i,
  /verrijkt/i,
  /nachtrapportage/i,
  /indicatief/i,
  /zorgleefplan/i,
  /geheugenpoli/i,
  /STIP/,
  /interventie/i,
  /peildatum/i,
]

/** Fields that the family view never shows (or that are not text). */
const HIDDEN = new Set([
  'snomed',
  'contributions',
  'transcriptRange',
  'source',
  'recordNumber',
  'family',
  'id',
  'eventId',
  'type',
  'status',
  'kind',
  'domain',
  'domains',
])

function visibleTexts(value: unknown, path = ''): { path: string; text: string }[] {
  if (typeof value === 'string') return [{ path, text: value }]
  if (Array.isArray(value)) return value.flatMap((v, i) => visibleTexts(v, `${path}[${i}]`))
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([k, v]) =>
      HIDDEN.has(k) ? [] : visibleTexts(v, path ? `${path}.${k}` : k),
    )
  return []
}

describe('family view', () => {
  const family = toFamilyView(journey)

  it('replaces texts by their plain-language version', () => {
    expect(family.client.diagnoses[0]).toBe(
      'Dementie door slecht werkende bloedvaten in de hersenen',
    )
    const mdo = family.events.find((e) => e.id === 'e17')
    expect(mdo?.title).toMatch(/^Teamoverleg/)
    expect(mdo?.mdo?.participants[0]?.role).toBe('Arts van het verpleeghuis')
    const hip = family.carePlan.items.find((i) => i.id === 'zp3')
    expect(hip?.interventions[1]?.description).toMatch(/opstaan, lopen/)
  })

  it('falls back to the professional text when no family text is given', () => {
    const e14 = family.events.find((e) => e.id === 'e14')
    expect(e14?.title).toBe('Gewicht begint te dalen')
  })

  it('leaves the professional view untouched', () => {
    expect(journey.client.diagnoses[0]).toBe('Dementie (vasculair)')
    expect(journey.events.find((e) => e.id === 'e17')?.title).toMatch(/^MDO/)
  })

  it('contains no medical jargon in anything the family sees', () => {
    const shown = {
      ...family,
      measurements: family.measurements.filter((m) => FAMILY_MEASUREMENT_IDS.includes(m.id)),
    }
    const found = visibleTexts(shown).flatMap(({ path, text }) =>
      JARGON.filter((re) => re.test(text)).map((re) => `${path}: ${re} in "${text}"`),
    )
    expect(found).toEqual([])
  })

  it('uses plain words in the fixed app texts for the family', () => {
    const found = visibleTexts(WORDING.familie).flatMap(({ path, text }) =>
      JARGON.filter((re) => re.test(text)).map((re) => `${path}: ${re} in "${text}"`),
    )
    expect(found).toEqual([])
  })

  it('rejects family texts that are not text', () => {
    const broken = structuredClone(mock) as Record<string, unknown> & typeof mock
    ;(broken.client as Record<string, unknown>).family = { diagnoses: [1, 2] }
    expect(validateJourney(broken)).toContain(
      'client.family.diagnoses: moet een tekst of een lijst met teksten zijn.',
    )
  })
})
