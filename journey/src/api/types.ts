/**
 * API contract for a journey (from the AI flow, or the demo data in public/mock).
 * Keys are English, all values (including enum values) are Dutch.
 * Dates are ISO strings: "2021-03" = month precision, "2026-10-09" = day precision.
 */

export const DOMAINS = [
  'gedrag',
  'voeding',
  'pijn-mobiliteit',
  'adl',
  'welzijn',
  'medisch',
  'familie',
  'levensverhaal',
] as const
export type Domain = (typeof DOMAINS)[number]

export const EVENT_TYPES = [
  'Opname',
  'Diagnose',
  'Gesprek',
  'MDO',
  'Evaluatie',
  'Incident',
  'Verandering',
  'Gepland',
  'Einde',
] as const
export type EventType = (typeof EVENT_TYPES)[number]

export const EVENT_STATUSES = ['gebeurd', 'gepland', 'verwacht'] as const
export type EventStatus = (typeof EVENT_STATUSES)[number]

export const PROPOSAL_KINDS = ['nieuw', 'vervangt', 'tegenstrijdig'] as const
export type ProposalKind = (typeof PROPOSAL_KINDS)[number]

export const ACTION_STATUSES = ['open', 'afgerond'] as const
export type ActionStatus = (typeof ACTION_STATUSES)[number]

export const CARE_PLAN_STATUSES = ['actief', 'bijgesteld', 'behaald'] as const
export type CarePlanStatus = (typeof CARE_PLAN_STATUSES)[number]

export const CARE_PLAN_ORIGIN_KINDS = ['nieuw', 'aangepast'] as const
export type CarePlanOriginKind = (typeof CARE_PLAN_ORIGIN_KINDS)[number]

export type CareLevel = 1 | 2 | 3 | 4 | 5

/**
 * Plain-language version of some of an object's texts, for the family view. Written by AI on the
 * server. Every field is optional: whatever is missing falls back to the professional text.
 */
export type FamilyText<T, K extends keyof T> = Partial<Pick<T, K>>

export interface JourneyResponse {
  client: Client
  /** Date of admission. */
  admissionDate: string
  /** Reference date ("Nu"): everything after it is planned or expected. */
  referenceDate: string
  /** The existing life story. */
  lifeStory: LifeStoryEntry[]
  phases: Phase[]
  measurements: Measurement[]
  events: JourneyEvent[]
  carePlan: CarePlan
  /** Kernpunten from the reports (optional). */
  keyPoints?: TextPoint[]
  /** Aandachtspunten from the reports (optional). */
  attentionPoints?: TextPoint[]
  /** Abbreviations used in the reports, when an abbreviation list is attached (optional). */
  abbreviations?: Abbreviation[]
  /** Where the data comes from and how reliable it is (optional). */
  meta?: JourneyMeta
  /**
   * Not part of the API: set by the app (normalize.ts) from the raw answer, before gaps are
   * filled. Per field path (see lib/availability.ts) whether it was filled, empty or not fetched.
   */
  availability?: Partial<Record<string, FieldStatus>>
}

/** "leeg": in the answer but empty. "niet-opgehaald": not in the answer at all. */
export type FieldStatus = 'gevuld' | 'leeg' | 'niet-opgehaald'

/** A short point from the reports, optionally with the date of the report it came from. */
export interface TextPoint {
  text: string
  date?: string
}

export interface Abbreviation {
  abbreviation: string
  meaning: string
}

export interface JourneyMeta {
  /** Processing status, as given by the source. */
  status?: string
  /** Shown instead of the default AI note in the header. */
  disclaimer?: string
  /** Parts of the journey the source could not provide. */
  notAvailable: string[]
  warnings: string[]
  /** True when some fields are filled with random demo values. */
  demoData: boolean
  /** Paths of the fields with demo values, e.g. "client.birthDate" or "events[].domains". */
  demoFields: string[]
}

export interface Client {
  name: string
  birthDate: string
  recordNumber: string
  ward: string
  diagnoses: string[]
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<Client, 'ward' | 'diagnoses'>
}

export interface LifeStoryEntry {
  id: string
  text: string
  /** Category in the life story, e.g. "Jeugd" or "Werk" (optional). */
  category?: string
  /** The event at which this sentence was added to the life story. */
  eventId?: string
}

export interface Phase {
  id: string
  title: string
  from: string
  to: string
  careLevel: CareLevel
  careNeed: string
  summary: string
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<Phase, 'title' | 'summary' | 'careNeed'>
}

export interface MeasurementValue {
  date: string
  value: number
}

export interface Measurement {
  id: string
  name: string
  unit: string
  explanation: string
  values: MeasurementValue[]
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<Measurement, 'name' | 'unit' | 'explanation'>
}

export interface Change {
  from: string
  to: string
  domain: Domain
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<Change, 'from' | 'to'>
}

export interface JourneyEvent {
  id: string
  date: string
  title: string
  type: EventType
  status: EventStatus
  domains: Domain[]
  description: string
  involved: string[]
  changes: Change[]
  decisions: string[]
  mdo?: Mdo
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<JourneyEvent, 'title' | 'description' | 'involved' | 'decisions'>
}

export interface Mdo {
  participants: MdoParticipant[]
  topics: MdoTopic[]
  lifeStoryProposals: LifeStoryProposal[]
}

export interface MdoParticipant {
  name: string
  role: string
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<MdoParticipant, 'role'>
}

export interface MdoTopic {
  title: string
  problem: string
  contributions: { speaker: string; text: string }[]
  decision?: string
  actions: MdoAction[]
  /** Transcript fragment, e.g. "00:15-02:40". */
  transcriptRange?: string
  snomed: { code: string; term: string }[]
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<MdoTopic, 'title' | 'problem' | 'decision'>
}

export interface MdoAction {
  description: string
  owner?: string
  deadline?: string
  status: ActionStatus
  /** Date the action was completed (when status is "afgerond"). */
  completedOn?: string
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<MdoAction, 'description'>
}

export interface LifeStoryProposal {
  kind: ProposalKind
  /** The existing sentence (for "vervangt" and "tegenstrijdig"). */
  current?: string
  proposed: string
  /** Transcript timestamp, e.g. "01:58". */
  source?: string
}

/**
 * The care plan, written with the STIP method:
 * S – Specifieke probleemomschrijving (problem, cause, signs: the PES structure)
 * T – Toetsbaar doel (goal)
 * I – Interventies (interventions)
 * P – Programmeren van de evaluatie (evaluation)
 */
export interface CarePlan {
  /** Date the care plan was last revised. */
  updatedOn: string
  items: CarePlanItem[]
}

export interface CarePlanItem {
  id: string
  /** Links the item to the journey's topics (colours, filters). */
  domain: Domain
  /** S – P: the problem. */
  problem: string
  /** S – E: cause or influencing factors (etiologie). */
  cause: string
  /** S – S: signs and symptoms. */
  signs: string[]
  /** T: the testable (SMART) goal. */
  goal: string
  /** I: what is done to reach the goal. */
  interventions: CarePlanIntervention[]
  /** P: when and how the goal is evaluated. */
  evaluation: CarePlanEvaluation
  status: CarePlanStatus
  /** Person or discipline responsible for this goal. */
  owner: string
  /** The MDO that created or changed this item. */
  origin?: CarePlanOrigin
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<CarePlanItem, 'problem' | 'cause' | 'signs' | 'goal'>
}

export interface CarePlanIntervention {
  description: string
  /** Who carries it out. */
  by?: string
  /** How often, e.g. "dagelijks om 20.00 uur". */
  frequency?: string
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<CarePlanIntervention, 'description' | 'by' | 'frequency'>
}

export interface CarePlanEvaluation {
  date: string
  /** How goal achievement is measured. */
  criteria: string
  /** Outcome, once evaluated. */
  result?: string
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<CarePlanEvaluation, 'criteria' | 'result'>
}

export interface CarePlanOrigin {
  eventId: string
  kind: CarePlanOriginKind
  /** What the MDO decided or changed. */
  note?: string
  /** Plain-language texts for the family view (optional). */
  family?: FamilyText<CarePlanOrigin, 'note'>
}
