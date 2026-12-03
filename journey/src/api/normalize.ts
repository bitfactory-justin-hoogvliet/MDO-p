/**
 * Turns the answer of the AI flow into something the journey contract can check.
 *
 * The flow fills some parts for real (from the reports), some with fixed or random demo values,
 * and leaves some empty (care-plan items, family texts). This is the one place that copes with
 * that: it finds the journey inside the flow's envelope, fills missing lists with [] and brings
 * the new fields (key points, attention points, abbreviations, meta) to one shape.
 * Afterwards validateJourney() still decides whether the result is usable.
 */

import { computeAvailability } from '@/lib/availability'

type Obj = Record<string, unknown>

/**
 * Find the journey in the flow's answer: the body itself, a JSON string, or somewhere inside
 * an envelope such as Langflow's outputs[0].outputs[0].results.message.text.
 * Returns undefined when no object with a "client" is found.
 */
export function unwrapFlowResponse(body: unknown, depth = 0): Obj | undefined {
  if (depth > 10) return undefined
  if (typeof body === 'string') {
    const parsed = parseJsonText(body)
    return parsed === undefined ? undefined : unwrapFlowResponse(parsed, depth + 1)
  }
  if (Array.isArray(body)) {
    for (const item of body) {
      const found = unwrapFlowResponse(item, depth + 1)
      if (found) return found
    }
    return undefined
  }
  if (!isObject(body)) return undefined
  if (isObject(body.client)) return body
  for (const value of Object.values(body)) {
    const found = unwrapFlowResponse(value, depth + 1)
    if (found) return found
  }
  return undefined
}

/** JSON inside a text, optionally wrapped in a ```json code fence. */
function parseJsonText(text: string): unknown {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/, '')
    .trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return undefined
  try {
    return JSON.parse(trimmed)
  } catch {
    return undefined
  }
}

/** Fill the gaps the flow leaves and bring the new fields to one shape. */
export function normalizeJourney(input: Obj): Obj {
  // Measured on the raw answer, so "empty" and "not fetched" stay distinguishable.
  const availability = computeAvailability(input)
  const journey = dropEmptyFamily(input) as Obj
  const referenceDate = journey.referenceDate

  const carePlan = isObject(journey.carePlan) ? journey.carePlan : {}
  const client = isObject(journey.client) ? journey.client : {}

  return {
    ...journey,
    client: {
      ...client,
      name: text(client.name),
      birthDate: text(client.birthDate),
      recordNumber: text(client.recordNumber),
      ward: text(client.ward),
      diagnoses: textList(client.diagnoses),
    },
    lifeStory: list(journey.lifeStory).map((entry, i) =>
      isObject(entry)
        ? { id: `levensverhaal-${i + 1}`, ...entry }
        : { id: `levensverhaal-${i + 1}`, text: String(entry) },
    ),
    phases: list(journey.phases),
    measurements: list(journey.measurements),
    events: list(journey.events).map(normalizeEvent),
    carePlan: {
      ...carePlan,
      updatedOn: carePlan.updatedOn ?? referenceDate,
      items: list(carePlan.items),
    },
    keyPoints: toTextPoints(journey.keyPoints),
    attentionPoints: toTextPoints(journey.attentionPoints),
    abbreviations: toAbbreviations(journey.abbreviations),
    meta: toMeta(journey.meta),
    availability,
  }
}

function normalizeEvent(event: unknown): unknown {
  if (!isObject(event)) return event
  return {
    ...event,
    domains: list(event.domains),
    involved: list(event.involved),
    changes: list(event.changes),
    decisions: list(event.decisions),
    ...(isObject(event.mdo) ? { mdo: normalizeMdo(event.mdo) } : {}),
  }
}

function normalizeMdo(mdo: Obj): Obj {
  return {
    ...mdo,
    participants: list(mdo.participants).map((p) =>
      typeof p === 'string' ? { name: p, role: '' } : p,
    ),
    topics: list(mdo.topics).map((topic) =>
      isObject(topic)
        ? {
            problem: '',
            ...topic,
            contributions: list(topic.contributions),
            snomed: list(topic.snomed),
            actions: list(topic.actions).map((a) =>
              typeof a === 'string'
                ? { description: a, status: 'open' }
                : isObject(a)
                  ? { status: 'open', ...a }
                  : a,
            ),
          }
        : topic,
    ),
    lifeStoryProposals: list(mdo.lifeStoryProposals),
  }
}

/** Strings, { text, date } objects, or an object of date → text(s). */
function toTextPoints(value: unknown): { text: string; date?: string }[] {
  if (isObject(value)) {
    return Object.entries(value).flatMap(([date, texts]) =>
      (Array.isArray(texts) ? texts : [texts])
        .filter((t): t is string => typeof t === 'string' && t.trim() !== '')
        .map((text) => ({ text, date })),
    )
  }
  return list(value).flatMap((item) => {
    if (typeof item === 'string') return item.trim() ? [{ text: item }] : []
    if (!isObject(item)) return []
    const text = firstText(item, ['text', 'description', 'point', 'content', 'value'])
    if (!text) return []
    const date = firstText(item, ['date', 'datum'])
    return [date ? { text, date } : { text }]
  })
}

/** A list of { abbreviation, meaning } (or Dutch keys), pairs, "AFK: betekenis", or a plain map. */
function toAbbreviations(value: unknown): { abbreviation: string; meaning: string }[] {
  let source = value
  if (isObject(source)) {
    const inner = source.abbreviations ?? source.afkortingen
    if (inner !== undefined) source = inner
  }
  const pairs: [string, string][] = isObject(source)
    ? Object.entries(source).map(([k, v]) => [k, typeof v === 'string' ? v : ''])
    : list(source).map((item): [string, string] => {
        if (Array.isArray(item)) return [String(item[0] ?? ''), String(item[1] ?? '')]
        if (typeof item === 'string') {
          const match = /^([^:=–]+?)\s*[:=–]\s*(.+)$/.exec(item)
          return match ? [match[1] ?? '', match[2] ?? ''] : ['', '']
        }
        if (!isObject(item)) return ['', '']
        return [
          firstText(item, ['abbreviation', 'afkorting', 'abbr', 'short', 'term', 'key']) ?? '',
          firstText(item, ['meaning', 'betekenis', 'description', 'full', 'value']) ?? '',
        ]
      })
  return pairs
    .map(([abbreviation, meaning]) => ({
      abbreviation: abbreviation.trim(),
      meaning: meaning.trim(),
    }))
    .filter((a) => a.abbreviation && a.meaning)
    .sort((a, b) => a.abbreviation.localeCompare(b.abbreviation, 'nl'))
}

function toMeta(value: unknown): Obj {
  const meta = isObject(value) ? value : {}
  const status = firstText(meta, ['status'])
  const disclaimer = firstText(meta, ['disclaimer'])
  return {
    ...(status ? { status } : {}),
    ...(disclaimer ? { disclaimer } : {}),
    notAvailable: textList(meta.notAvailable),
    warnings: textList(meta.warnings),
    demoData: meta.demoData === true || meta.demoData === 'true',
    demoFields: textList(meta.demoFields),
  }
}

/** Remove "family" values that are not an object (e.g. null); the views then use the normal texts. */
function dropEmptyFamily(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(dropEmptyFamily)
  if (!isObject(value)) return value
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key, v]) => key !== 'family' || isObject(v))
      .map(([key, v]) => [key, dropEmptyFamily(v)]),
  )
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function textList(value: unknown): string[] {
  if (typeof value === 'string') return value.trim() ? [value] : []
  return list(value).filter((v): v is string => typeof v === 'string' && v.trim() !== '')
}

function firstText(obj: Obj, keys: string[]): string | undefined {
  for (const key of keys) {
    const v = obj[key]
    if (typeof v === 'string' && v.trim()) return v
  }
  return undefined
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function isObject(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
