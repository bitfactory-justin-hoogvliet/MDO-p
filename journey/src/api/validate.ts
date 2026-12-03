import {
  ACTION_STATUSES,
  CARE_PLAN_ORIGIN_KINDS,
  CARE_PLAN_STATUSES,
  DOMAINS,
  EVENT_STATUSES,
  EVENT_TYPES,
  PROPOSAL_KINDS,
  type JourneyResponse,
} from './types'

/**
 * Checks a response against the contract. Returns a list of problems in plain Dutch;
 * an empty list means the response is usable. Used for the API response and the mock test.
 */
export function validateJourney(input: unknown): string[] {
  const errors: string[] = []
  const add = (msg: string) => errors.push(msg)

  if (!isObject(input)) return ['De response is geen JSON-object.']
  const j = input as Partial<JourneyResponse>

  // Client fields may be empty: the app then shows "niet gevuld" instead of refusing the journey.
  if (!isObject(j.client)) add('"client" ontbreekt.')
  else {
    for (const key of ['name', 'birthDate', 'recordNumber', 'ward'] as const) {
      if (typeof j.client[key] !== 'string') add(`"client.${key}" moet een tekst zijn.`)
    }
    if (j.client.birthDate && !isIsoDate(j.client.birthDate, true))
      add('"client.birthDate" moet een volledige datum zijn (jjjj-mm-dd).')
    if (!Array.isArray(j.client.diagnoses)) add('"client.diagnoses" moet een lijst zijn.')
  }

  if (!isIsoDate(j.admissionDate)) add('"admissionDate" is geen geldige datum.')
  if (!isIsoDate(j.referenceDate, true))
    add('"referenceDate" moet een volledige datum zijn (jjjj-mm-dd).')

  const phases = list(j.phases, 'phases', add)
  phases.forEach((p, i) => {
    const at = `phases[${i}]`
    if (!isText(p.id) || !isText(p.title)) add(`${at}: "id" en "title" zijn verplicht.`)
    if (!isIsoDate(p.from) || !isIsoDate(p.to)) add(`${at}: "from" en "to" moeten datums zijn.`)
    else if (p.to < p.from) add(`${at}: "to" ligt voor "from".`)
    if (![1, 2, 3, 4, 5].includes(p.careLevel)) add(`${at}: "careLevel" moet 1 tot en met 5 zijn.`)
  })

  const measurements = list(j.measurements, 'measurements', add)
  measurements.forEach((m, i) => {
    const at = `measurements[${i}]`
    if (!isText(m.id) || !isText(m.name)) add(`${at}: "id" en "name" zijn verplicht.`)
    if (!Array.isArray(m.values) || m.values.length < 2) add(`${at}: minstens twee waarden nodig.`)
    else
      m.values.forEach((v, k) => {
        if (!isIsoDate(v.date) || typeof v.value !== 'number')
          add(`${at}.values[${k}]: ongeldige datum of waarde.`)
      })
  })

  const events = list(j.events, 'events', add)
  const eventIds = new Set<string>()
  events.forEach((e, i) => {
    const at = `events[${i}]`
    if (!isText(e.id)) add(`${at}: "id" ontbreekt.`)
    else if (eventIds.has(e.id)) add(`${at}: id "${e.id}" komt dubbel voor.`)
    else eventIds.add(e.id)
    if (!isIsoDate(e.date)) add(`${at}: "date" is geen geldige datum.`)
    if (!isText(e.title)) add(`${at}: "title" ontbreekt.`)
    if (!includes(EVENT_TYPES, e.type)) add(`${at}: onbekend type "${String(e.type)}".`)
    if (!includes(EVENT_STATUSES, e.status)) add(`${at}: onbekende status "${String(e.status)}".`)
    if (!Array.isArray(e.domains) || e.domains.length === 0) add(`${at}: "domains" is leeg.`)
    else e.domains.forEach((d) => !includes(DOMAINS, d) && add(`${at}: onbekend domein "${d}".`))
    if (!Array.isArray(e.changes)) add(`${at}: "changes" moet een lijst zijn.`)
    else
      e.changes.forEach(
        (c, k) => !includes(DOMAINS, c.domain) && add(`${at}.changes[${k}]: onbekend domein.`),
      )
    if (!Array.isArray(e.involved) || !Array.isArray(e.decisions))
      add(`${at}: "involved" en "decisions" moeten lijsten zijn.`)
    if (e.mdo) {
      if (!Array.isArray(e.mdo.topics)) add(`${at}.mdo: "topics" moet een lijst zijn.`)
      else
        e.mdo.topics.forEach((t, k) =>
          list(t.actions, `${at}.mdo.topics[${k}].actions`, add).forEach((a, n) => {
            const where = `${at}.mdo.topics[${k}].actions[${n}]`
            if (!includes(ACTION_STATUSES, a.status))
              add(`${where}: onbekende status "${String(a.status)}" (open of afgerond).`)
            if (a.deadline !== undefined && !isIsoDate(a.deadline, true))
              add(`${where}: "deadline" is geen volledige datum.`)
            if (a.completedOn !== undefined && !isIsoDate(a.completedOn, true))
              add(`${where}: "completedOn" is geen volledige datum.`)
          }),
        )
      if (!Array.isArray(e.mdo.lifeStoryProposals))
        add(`${at}.mdo: "lifeStoryProposals" moet een lijst zijn.`)
      else
        e.mdo.lifeStoryProposals.forEach(
          (p, k) =>
            !includes(PROPOSAL_KINDS, p.kind) &&
            add(`${at}.mdo.lifeStoryProposals[${k}]: onbekend soort "${String(p.kind)}".`),
        )
    }
  })

  list(j.lifeStory, 'lifeStory', add).forEach((s, i) => {
    if (!isText(s.text)) add(`lifeStory[${i}]: "text" ontbreekt.`)
    if (s.eventId !== undefined && !eventIds.has(s.eventId))
      add(`lifeStory[${i}]: verwijst naar onbekende gebeurtenis "${s.eventId}".`)
  })

  if (!isObject(j.carePlan)) add('"carePlan" ontbreekt.')
  else {
    if (!isIsoDate(j.carePlan.updatedOn)) add('"carePlan.updatedOn" is geen geldige datum.')
    const itemIds = new Set<string>()
    list(j.carePlan.items, 'carePlan.items', add).forEach((item, i) => {
      const at = `carePlan.items[${i}]`
      if (!isText(item.id)) add(`${at}: "id" ontbreekt.`)
      else if (itemIds.has(item.id)) add(`${at}: id "${item.id}" komt dubbel voor.`)
      else itemIds.add(item.id)
      if (!includes(DOMAINS, item.domain)) add(`${at}: onbekend domein "${String(item.domain)}".`)
      for (const key of ['problem', 'cause', 'goal', 'owner'] as const) {
        if (!isText(item[key])) add(`${at}: "${key}" ontbreekt.`)
      }
      if (!Array.isArray(item.signs)) add(`${at}: "signs" moet een lijst zijn.`)
      if (!Array.isArray(item.interventions) || item.interventions.length === 0)
        add(`${at}: minstens één interventie nodig.`)
      if (!isObject(item.evaluation) || !isIsoDate(item.evaluation.date))
        add(`${at}: "evaluation.date" is geen geldige datum.`)
      else if (!isText(item.evaluation.criteria)) add(`${at}: "evaluation.criteria" ontbreekt.`)
      if (!includes(CARE_PLAN_STATUSES, item.status))
        add(`${at}: onbekende status "${String(item.status)}".`)
      if (item.origin) {
        if (!eventIds.has(item.origin.eventId))
          add(`${at}: "origin" verwijst naar onbekende gebeurtenis "${item.origin.eventId}".`)
        if (!includes(CARE_PLAN_ORIGIN_KINDS, item.origin.kind))
          add(`${at}: onbekende herkomst "${String(item.origin.kind)}".`)
      }
    })
  }

  for (const key of ['keyPoints', 'attentionPoints'] as const) {
    if (j[key] === undefined) continue
    list(j[key], key, add).forEach((p, i) => {
      if (!isText(p.text)) add(`${key}[${i}]: "text" ontbreekt.`)
      if (p.date !== undefined && !isIsoDate(p.date)) add(`${key}[${i}]: "date" is geen datum.`)
    })
  }
  if (j.abbreviations !== undefined)
    list(j.abbreviations, 'abbreviations', add).forEach((a, i) => {
      if (!isText(a.abbreviation) || !isText(a.meaning))
        add(`abbreviations[${i}]: "abbreviation" en "meaning" zijn verplicht.`)
    })
  if (j.meta !== undefined) {
    if (!isObject(j.meta)) add('"meta" moet een object zijn.')
    else {
      for (const key of ['notAvailable', 'warnings', 'demoFields'] as const)
        list(j.meta[key], `meta.${key}`, add)
      if (typeof j.meta.demoData !== 'boolean') add('"meta.demoData" moet true of false zijn.')
    }
  }

  // availability is set by the app, not by the API; its "family" key is a status, not texts.
  checkFamilyTexts({ ...(input as object), availability: undefined }, '', add)

  return errors
}

/**
 * Every optional "family" object (plain-language texts) may only hold texts or lists of texts.
 * Walks the whole response, so new objects with family texts are checked automatically.
 */
function checkFamilyTexts(value: unknown, at: string, add: (msg: string) => void): void {
  if (Array.isArray(value)) {
    value.forEach((v, i) => checkFamilyTexts(v, `${at}[${i}]`, add))
    return
  }
  if (!isObject(value)) return
  for (const [key, v] of Object.entries(value)) {
    const path = at ? `${at}.${key}` : key
    if (key === 'family') {
      if (!isObject(v)) add(`${path}: moet een object met teksten zijn.`)
      else
        for (const [field, text] of Object.entries(v)) {
          const ok =
            typeof text === 'string' ||
            (Array.isArray(text) && text.every((t) => typeof t === 'string'))
          if (!ok) add(`${path}.${field}: moet een tekst of een lijst met teksten zijn.`)
        }
    } else checkFamilyTexts(v, path, add)
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isText(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== ''
}

function isIsoDate(v: unknown, dayOnly = false): v is string {
  if (typeof v !== 'string') return false
  return dayOnly ? /^\d{4}-\d{2}-\d{2}$/.test(v) : /^\d{4}-\d{2}(-\d{2})?$/.test(v)
}

function includes<T extends string>(allowed: readonly T[], v: unknown): v is T {
  return allowed.includes(v as T)
}

function list<T>(v: T[] | undefined, name: string, add: (m: string) => void): T[] {
  if (Array.isArray(v)) return v
  add(`"${name}" moet een lijst zijn.`)
  return []
}
