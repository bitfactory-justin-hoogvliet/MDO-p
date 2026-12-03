import type { FieldStatus, JourneyResponse } from '@/api/types'

/**
 * Every field of the API answer the app keeps track of, with a readable name.
 * "[]" means: the field inside each item of that list (e.g. every event's "decisions").
 */
export const TRACKED_FIELDS = {
  'client.name': 'naam',
  'client.birthDate': 'geboortedatum',
  'client.recordNumber': 'dossiernummer',
  'client.ward': 'afdeling',
  'client.diagnoses': 'diagnoses',
  admissionDate: 'opnamedatum',
  referenceDate: 'peildatum',
  lifeStory: 'levensverhaal',
  'lifeStory[].category': 'categorieën levensverhaal',
  'lifeStory[].eventId': 'koppeling levensverhaal aan gebeurtenis',
  phases: 'fases',
  measurements: 'metingen',
  events: 'gebeurtenissen',
  'events[].description': 'beschrijving gebeurtenissen',
  'events[].domains': 'onderwerpen',
  'events[].involved': 'betrokkenen',
  'events[].changes': 'veranderingen',
  'events[].decisions': 'afspraken',
  'events[].mdo': 'MDO-verslagen',
  'events[].mdo.participants': 'MDO-deelnemers',
  'events[].mdo.topics': 'MDO-onderwerpen',
  'events[].mdo.topics[].actions': 'MDO-acties',
  'events[].mdo.lifeStoryProposals': 'voorstellen levensverhaal',
  'carePlan.updatedOn': 'datum zorgplan',
  'carePlan.items': 'zorgplandoelen',
  keyPoints: 'kernpunten',
  attentionPoints: 'aandachtspunten',
  abbreviations: 'afkortingen',
  family: 'teksten voor familie',
} as const

export type TrackedField = keyof typeof TRACKED_FIELDS

export const FIELD_STATUS_LABELS: Record<FieldStatus, string> = {
  gevuld: 'Gevuld',
  leeg: 'Niet gevuld',
  'niet-opgehaald': 'Niet opgehaald',
}

export const FIELD_STATUS_EXPLANATIONS: Record<FieldStatus, string> = {
  gevuld: '',
  leeg: 'Dit veld zat wel in het antwoord van de API, maar was leeg.',
  'niet-opgehaald': 'Dit veld zat niet in het antwoord van de API.',
}

type Obj = Record<string, unknown>

/**
 * Status of every tracked field in the raw API answer, before any gap is filled.
 * A field inside list items only gets a status when its list has items; otherwise the list's
 * own status already tells the story.
 */
export function computeAvailability(raw: Obj): Partial<Record<TrackedField, FieldStatus>> {
  const result: Partial<Record<TrackedField, FieldStatus>> = {}
  for (const path of Object.keys(TRACKED_FIELDS) as TrackedField[]) {
    const status = path === 'family' ? familyStatus(raw) : pathStatus(raw, path)
    if (status) result[path] = status
  }
  return result
}

function pathStatus(raw: Obj, path: string): FieldStatus | undefined {
  const segments = path.split('.')
  const key = segments.pop() as string
  let parents: unknown[] = [raw]
  for (const segment of segments) {
    const isList = segment.endsWith('[]')
    const name = isList ? segment.slice(0, -2) : segment
    parents = parents.flatMap((p) => {
      if (!isObject(p)) return []
      const value = p[name]
      if (!isList) return [value]
      return Array.isArray(value) ? value : []
    })
  }
  const objects = parents.filter(isObject)
  if (objects.length === 0) {
    // A plain parent object (client, carePlan) that is missing: the field was not fetched.
    return segments.some((s) => s.endsWith('[]')) ? undefined : 'niet-opgehaald'
  }
  const present = objects.filter((o) => key in o).map((o) => o[key])
  if (present.length === 0) return 'niet-opgehaald'
  return present.every(isEmptyValue) ? 'leeg' : 'gevuld'
}

/** Family texts can sit on many objects: not fetched when none exist, empty when all are empty. */
function familyStatus(raw: Obj): FieldStatus {
  const found: unknown[] = []
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk)
    else if (isObject(value))
      for (const [k, v] of Object.entries(value)) {
        if (k === 'family') found.push(v)
        else walk(v)
      }
  }
  walk(raw)
  if (found.length === 0) return 'niet-opgehaald'
  return found.every(isEmptyValue) ? 'leeg' : 'gevuld'
}

/** Status of a field for the whole journey. Without information it counts as filled. */
export function fieldStatus(journey: JourneyResponse, path: TrackedField): FieldStatus {
  const status = journey.availability?.[path] ?? 'gevuld'
  // Missing and reported by the source as not available (meta.notAvailable): not fetched.
  if (status === 'leeg' && reportedAsNotAvailable(journey, path)) return 'niet-opgehaald'
  return status
}

/**
 * Status of one item's value (e.g. this event's decisions): filled when it has a value,
 * otherwise "not fetched" when the API never sends this field, else "empty".
 */
export function valueStatus(
  journey: JourneyResponse,
  path: TrackedField,
  value: unknown,
): FieldStatus {
  if (!isEmptyValue(value)) return 'gevuld'
  return fieldStatus(journey, path) === 'niet-opgehaald' ? 'niet-opgehaald' : 'leeg'
}

export interface MissingField {
  path: string
  label: string
}

/** Names for paths the source may report in meta.notAvailable or meta.demoFields. */
const OTHER_LABELS: Record<string, string> = {
  carePlan: 'zorgplan',
  client: 'cliëntgegevens',
  'events[].title': 'titels gebeurtenissen',
  'events[].type': 'soort gebeurtenis',
  'events[].status': 'status gebeurtenissen',
  'events[].mdo.topics[].problem': 'probleem per MDO-onderwerp',
  'events[].mdo.topics[].contributions': 'inbreng per MDO-onderwerp',
  'events[].mdo.topics[].decision': 'MDO-besluiten',
  'events[].mdo.topics[].transcriptRange': 'transcriptfragmenten',
  'events[].mdo.topics[].snomed': 'SNOMED-suggesties',
  'events[].mdo.topics[].actions[].status': 'status van MDO-acties',
  'events[].mdo.topics[].actions[].owner': 'eigenaar van MDO-acties',
  'events[].mdo.topics[].actions[].deadline': 'deadline van MDO-acties',
}

/** "events[3].domains" → "events[].domains". */
function normalizePath(path: string): string {
  return path.trim().replace(/\[\d+\]/g, '[]')
}

/**
 * An entry of meta.notAvailable or meta.demoFields as a field path. The source may send a path
 * ("client.birthDate") or a readable name ("Teksten voor familie").
 */
function sourceKey(entry: string): string {
  const path = normalizePath(entry)
  if (path in TRACKED_FIELDS || path in OTHER_LABELS) return path
  const byLabel = Object.entries({ ...TRACKED_FIELDS, ...OTHER_LABELS }).find(
    ([, label]) => label.toLowerCase() === entry.trim().toLowerCase(),
  )
  return byLabel ? byLabel[0] : entry.trim()
}

/** A reported path also covers the fields under it ("carePlan" covers "carePlan.items"). */
function covers(reported: string, path: string): boolean {
  return path === reported || path.startsWith(`${reported}.`) || path.startsWith(`${reported}[]`)
}

/**
 * Fields the source reports as not available, without those that are on screen anyway because
 * they were filled with demo values (meta.demoFields): the demo bar already names those.
 */
function reportedNotAvailable(journey: JourneyResponse): string[] {
  const demo = (journey.meta?.demoFields ?? []).map(sourceKey)
  return [...new Set((journey.meta?.notAvailable ?? []).map(sourceKey))].filter((key) => {
    if (demo.some((d) => covers(d, key))) return false
    return journey.availability?.[key] !== 'gevuld'
  })
}

function reportedAsNotAvailable(journey: JourneyResponse, path: string): boolean {
  return reportedNotAvailable(journey).some((key) => covers(key, path))
}

/**
 * Everything that is not filled or not fetched, for the overview in the header.
 * "Not fetched" also includes what the source itself reports in meta.notAvailable; such a field
 * is listed once, under "not fetched", also when it was sent empty.
 */
export function missingFields(journey: JourneyResponse): {
  empty: MissingField[]
  notFetched: MissingField[]
} {
  const entries = Object.entries(journey.availability ?? {}) as [TrackedField, FieldStatus][]
  const pick = (status: FieldStatus) =>
    entries.filter(([, s]) => s === status).map(([path]) => ({ path, label: TRACKED_FIELDS[path] }))
  const reported = reportedNotAvailable(journey)
  const fromSource = reported.map((path) => ({ path, label: fieldLabel(path) }))
  const notFetched = [...pick('niet-opgehaald'), ...fromSource].filter(
    (field, i, all) =>
      all.findIndex((f) => f.label.toLowerCase() === field.label.toLowerCase()) === i,
  )
  const empty = pick('leeg').filter((f) => !reported.some((key) => covers(key, f.path)))
  return { empty, notFetched }
}

/** Readable name of a field path such as "events[].domains" or "events[3].domains". */
export function fieldLabel(path: string): string {
  const key = normalizePath(path)
  if (key in TRACKED_FIELDS) return TRACKED_FIELDS[key as TrackedField]
  return OTHER_LABELS[key] ?? path
}

export function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  if (isObject(value)) return Object.keys(value).length === 0
  return false
}

function isObject(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
