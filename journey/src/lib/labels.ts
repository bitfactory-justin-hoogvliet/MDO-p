import type {
  ActionStatus,
  CareLevel,
  CarePlanOriginKind,
  CarePlanStatus,
  Domain,
  EventStatus,
  ProposalKind,
} from '@/api/types'
import type { PhaseStatus } from './derive'
import type { Audience, Variant } from '@/stores/settings'

/** Label and colour per domain (colours have enough contrast on white). */
export const DOMAIN_LABELS: Record<Domain, { label: string; color: string }> = {
  gedrag: { label: 'Gedrag en slaap', color: '#6a4bb5' },
  voeding: { label: 'Voeding en gewicht', color: '#a65b00' },
  'pijn-mobiliteit': { label: 'Pijn en mobiliteit', color: '#b3261e' },
  adl: { label: 'Zelfstandigheid', color: '#0b6b7d' },
  welzijn: { label: 'Welzijn en dagbesteding', color: '#2a7a34' },
  medisch: { label: 'Medisch', color: '#1a5fb4' },
  familie: { label: 'Familie en netwerk', color: '#a1387a' },
  levensverhaal: { label: 'Levensverhaal', color: '#4d5f6b' },
}

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  gebeurd: 'Gebeurd',
  gepland: 'Gepland',
  verwacht: 'Verwacht · indicatief',
}

export const PHASE_STATUS_LABELS: Record<PhaseStatus, string> = {
  afgerond: 'Afgerond',
  huidig: 'Huidige fase',
  verwacht: 'Verwacht · indicatief',
}

export const CARE_LEVEL_LABELS: Record<CareLevel, string> = {
  1: 'Zeer licht',
  2: 'Licht',
  3: 'Matig',
  4: 'Zwaar',
  5: 'Zeer zwaar',
}

export const PROPOSAL_LABELS: Record<ProposalKind, string> = {
  nieuw: 'Nieuw',
  vervangt: 'Vervangt',
  tegenstrijdig: 'Tegenstrijdig',
}

export const VARIANT_LABELS: Record<Variant, { label: string; description: string }> = {
  boek: { label: 'Levensboek', description: 'De journey als hoofdstukken, om te lezen' },
  tijdlijn: { label: 'Tijdlijn', description: 'Alle gebeurtenissen op één tijdas' },
  dashboard: { label: 'Dashboard', description: 'Overzicht in één oogopslag' },
}

export const AUDIENCE_LABELS: Record<Audience, { label: string; description: string }> = {
  zorg: { label: 'Zorg', description: 'Volledige weergave voor zorgprofessionals' },
  familie: { label: 'Familie', description: 'Verhalende weergave zonder klinische details' },
}

export const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  open: 'Open',
  afgerond: 'Afgerond',
}

export const CARE_PLAN_STATUS_LABELS: Record<CarePlanStatus, string> = {
  actief: 'Actief',
  bijgesteld: 'Bijgesteld',
  behaald: 'Behaald',
}

export const CARE_PLAN_ORIGIN_LABELS: Record<CarePlanOriginKind, string> = {
  nieuw: 'Nieuw doel',
  aangepast: 'Doel aangepast',
}

/** The four parts of the STIP method. */
export const STIP_LABELS = {
  S: 'Probleem',
  T: 'Doel',
  I: 'Interventies',
  P: 'Evaluatie',
} as const
