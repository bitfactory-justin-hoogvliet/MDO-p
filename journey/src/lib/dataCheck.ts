import { JourneyFetchError } from '@/api/journey'
import { normalizeJourney, unwrapFlowResponse } from '@/api/normalize'
import type { JourneyResponse } from '@/api/types'
import { validateJourney } from '@/api/validate'
import { fieldLabel } from '@/lib/availability'

/**
 * Checks the content of the data that comes in, before the app shows it.
 *
 * The incoming data may contain empty or broken parts. Those do not stop the journey: an item
 * that breaks the contract (an event without a valid date, a measurement with one value, …) is
 * left out, a broken date gets a fallback, and the rest is loaded. Everything that was left out
 * or adjusted is returned as an issue, so the page can list it at the bottom.
 *
 * Only when there is no patient data at all, or the data cannot be repaired, does this throw.
 */

export interface DataIssue {
  /** Where in the answer, e.g. "events[2]" or "referenceDate". */
  path: string
  /** Readable name of the part, e.g. "gebeurtenissen". */
  label: string
  /** Name of the item, when it has one (e.g. the title of an event). */
  item?: string
  /** What was wrong, in plain Dutch. */
  problem: string
  /** What the app did about it. */
  fix: string
}

export interface DataCheckResult {
  journey: JourneyResponse
  issues: DataIssue[]
}

/** Repairs can uncover new problems (a measurement left with one value); a few rounds suffice. */
const MAX_ROUNDS = 5

export function checkJourneyData(body: unknown, source = 'De API'): DataCheckResult {
  const found = unwrapFlowResponse(body)
  if (!found) {
    const keys = body && typeof body === 'object' ? Object.keys(body).join(', ') : typeof body
    throw new JourneyFetchError(`${source} gaf geen patiëntdata terug.`, [
      `Geen object met "client" gevonden. Bovenste velden in het antwoord: ${keys || '(geen)'}.`,
    ])
  }

  const journey = structuredClone(normalizeJourney(found))
  const issues: DataIssue[] = []

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const problems = validateJourney(journey)
    if (problems.length === 0) return { journey: journey as unknown as JourneyResponse, issues }
    if (!repair(journey, problems, issues)) break
  }

  const left = validateJourney(journey)
  if (left.length === 0) return { journey: journey as unknown as JourneyResponse, issues }
  throw new JourneyFetchError(
    `${source} gaf een journey terug die niet aan het contract voldoet.`,
    left,
  )
}

type Obj = Record<string, unknown>

/** Repair what can be repaired. Returns false when nothing could be done. */
function repair(journey: Obj, problems: string[], issues: DataIssue[]): boolean {
  let changed = false
  const removals = new Map<string, Map<number, DataIssue>>()

  for (const message of problems) {
    const parsed = parseProblem(message)
    if (!parsed) continue
    const { path, problem } = parsed

    // Broken family texts: drop them; the views then use the professional texts.
    const family = /^(.*?)(?:^|\.)family(?:\.|$)/.exec(path)
    if (family) {
      const owner = family[1] ? getAt(journey, family[1]) : journey
      if (isObject(owner) && 'family' in owner) {
        delete owner.family
        issues.push({
          path: family[1] ? `${family[1]}.family` : 'family',
          label: 'teksten voor familie',
          problem,
          fix: 'Niet getoond; de teksten voor het zorgteam worden gebruikt.',
        })
        changed = true
      }
      continue
    }

    // A link to an event that does not exist: keep the item, drop the link.
    if (problem.includes('verwijst naar onbekende gebeurtenis')) {
      const item = getAt(journey, path)
      const key = path.startsWith('lifeStory') ? 'eventId' : 'origin'
      if (isObject(item) && key in item) {
        delete item[key]
        issues.push({
          path,
          label: fieldLabel(listPath(path) ?? path),
          item: itemName(item),
          problem,
          fix: 'Koppeling met de gebeurtenis weggelaten.',
        })
        changed = true
      }
      continue
    }

    const fallback = FALLBACKS[path]
    if (fallback) {
      const value = fallback(journey)
      setAt(journey, path, value)
      issues.push({
        path,
        label: fieldLabel(path),
        problem,
        fix: value ? `Vervangen door ${value}.` : 'Leeg gelaten.',
      })
      changed = true
      continue
    }

    // Anything inside a list: leave out the innermost item the problem is about.
    const item = innermostItem(path)
    if (item) {
      const forList = removals.get(item.list) ?? new Map<number, DataIssue>()
      removals.set(item.list, forList)
      const known = forList.get(item.index)
      if (known) known.problem += ` ${problem}`
      else
        forList.set(item.index, {
          path: `${item.list}[${item.index}]`,
          label: fieldLabel(item.list),
          item: itemName(getAt(journey, `${item.list}[${item.index}]`)),
          problem,
          fix: 'Niet getoond.',
        })
    }
  }

  for (const [path, indexes] of removals) {
    const list = getAt(journey, path)
    if (!Array.isArray(list)) continue
    setAt(
      journey,
      path,
      list.filter((_, i) => !indexes.has(i)),
    )
    issues.push(...indexes.values())
    changed = true
  }

  return changed
}

/** Replacement values for top-level fields; an empty string means "leave empty". */
const FALLBACKS: Record<string, (journey: Obj) => string> = {
  'client.birthDate': () => '',
  referenceDate: () => today(),
  admissionDate: (journey) => earliestDate(journey) ?? validDay(journey.referenceDate) ?? today(),
  'carePlan.updatedOn': (journey) => validDay(journey.referenceDate) ?? today(),
}

/**
 * The path a problem is about and the problem itself. validateJourney writes either
 * `events[2].mdo: "topics" moet …` or `"referenceDate" moet …`.
 */
function parseProblem(message: string): { path: string; problem: string } | undefined {
  const prefixed = /^([A-Za-z][\w.[\]]*): (.+)$/.exec(message)
  if (prefixed) return { path: prefixed[1]!, problem: prefixed[2]! }
  const quoted = /^"([\w.[\]]+)" (.+)$/.exec(message)
  if (quoted) return { path: quoted[1]!, problem: message }
  return undefined
}

/** "events[2].mdo.topics[0]" → { list: "events[2].mdo.topics", index: 0 }. */
function innermostItem(path: string): { list: string; index: number } | undefined {
  const match = /^(.*)\[(\d+)\]/.exec(path)
  return match ? { list: match[1]!, index: Number(match[2]) } : undefined
}

/** The list an item path belongs to: "carePlan.items[3]" → "carePlan.items". */
function listPath(path: string): string | undefined {
  return innermostItem(path)?.list
}

function itemName(item: unknown): string | undefined {
  if (!isObject(item)) return undefined
  for (const key of ['title', 'name', 'problem', 'description', 'text', 'abbreviation', 'id']) {
    const value = item[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return undefined
}

function tokens(path: string): (string | number)[] {
  return [...path.matchAll(/([^.[\]]+)|\[(\d+)\]/g)].map((m) =>
    m[2] !== undefined ? Number(m[2]) : m[1]!,
  )
}

function getAt(root: unknown, path: string): unknown {
  let value = root
  for (const token of tokens(path)) {
    if (value === null || typeof value !== 'object') return undefined
    value = (value as Record<string | number, unknown>)[token]
  }
  return value
}

function setAt(root: Obj, path: string, value: unknown): void {
  const all = tokens(path)
  const last = all.pop()
  const parent = all.length ? getAt(root, all.join('.')) : root
  if (last !== undefined && parent && typeof parent === 'object')
    (parent as Record<string | number, unknown>)[last] = value
}

function earliestDate(journey: Obj): string | undefined {
  const dates = [
    ...list(journey.phases).map((p) => (isObject(p) ? p.from : undefined)),
    ...list(journey.events).map((e) => (isObject(e) ? e.date : undefined)),
  ].filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}(-\d{2})?$/.test(d))
  return dates.sort()[0]
}

function validDay(value: unknown): string | undefined {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined
}

/** Today as yyyy-mm-dd in local time. */
function today(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function isObject(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
