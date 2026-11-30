import type { EventStatus, EventType } from '@/api/types'
import type { PhaseStatus } from './derive'
import type { Audience } from '@/stores/settings'

/** Fixed app texts that differ per audience: professional terms for Zorg, plain words for Familie. */
export interface Wording {
  /** The multidisciplinary meeting, inside a sentence. */
  mdo: string
  /** Same, at the start of a sentence or as a label. */
  Mdo: string
  prepTitle: string
  mdoReport: string
  referenceDate: string
  carePlanMeta: string
  carePlanIntroMethod: string
  /** Show the S/T/I/P letters of the method. */
  showStipLetters: boolean
  stip: { S: string; T: string; I: string; P: string }
  evaluateOn: string
  carePlanToEvaluate: string
  noGoalsToEvaluate: string
  carePlanEvaluation: string
  carePlanEvaluations: string
  expectedSuffix: string
  expectedPhase: string
  eventType: Record<EventType, string>
  eventStatus: Record<EventStatus, string>
  phaseStatus: Record<PhaseStatus, string>
}

const EVENT_TYPES_ZORG: Record<EventType, string> = {
  Opname: 'Opname',
  Diagnose: 'Diagnose',
  Gesprek: 'Gesprek',
  MDO: 'MDO',
  Evaluatie: 'Evaluatie',
  Incident: 'Incident',
  Verandering: 'Verandering',
  Gepland: 'Gepland',
  Einde: 'Einde',
}

export const WORDING: Record<Audience, Wording> = {
  zorg: {
    mdo: 'MDO',
    Mdo: 'MDO',
    prepTitle: 'MDO-voorbereiding',
    mdoReport: 'Verslag van het MDO',
    referenceDate: 'Peildatum',
    carePlanMeta: 'Zorgplan volgens de STIP-methode',
    carePlanIntroMethod: ' Per doel volgens de STIP-methode.',
    showStipLetters: true,
    stip: { S: 'Probleem', T: 'Doel', I: 'Interventies', P: 'Evaluatie' },
    evaluateOn: 'Evalueren',
    carePlanToEvaluate: 'Zorgplan: nu evalueren',
    noGoalsToEvaluate: 'Geen doelen om bij dit MDO te evalueren.',
    carePlanEvaluation: 'Zorgplan-evaluatie',
    carePlanEvaluations: 'Zorgplan-evaluaties',
    expectedSuffix: ' (indicatief)',
    expectedPhase: 'Verwachte fase (indicatief)',
    eventType: EVENT_TYPES_ZORG,
    eventStatus: { gebeurd: 'Gebeurd', gepland: 'Gepland', verwacht: 'Verwacht · indicatief' },
    phaseStatus: {
      afgerond: 'Afgerond',
      huidig: 'Huidige fase',
      verwacht: 'Verwacht · indicatief',
    },
  },
  familie: {
    mdo: 'teamoverleg',
    Mdo: 'Teamoverleg',
    prepTitle: 'Het teamoverleg',
    mdoReport: 'Verslag van het teamoverleg',
    referenceDate: 'Stand van zaken op',
    carePlanMeta: 'Het zorgplan',
    carePlanIntroMethod: '',
    showStipLetters: false,
    stip: {
      S: 'Wat speelt er',
      T: 'Wat we willen bereiken',
      I: 'Wat we doen',
      P: 'Wanneer we kijken of het helpt',
    },
    evaluateOn: 'Bespreken op',
    carePlanToEvaluate: 'Zorgplan: nu bespreken',
    noGoalsToEvaluate: 'Er zijn geen doelen om bij dit teamoverleg te bespreken.',
    carePlanEvaluation: 'Zorgplan bespreken',
    carePlanEvaluations: 'Momenten om het zorgplan te bespreken',
    expectedSuffix: ' (verwachting)',
    expectedPhase: 'Verwachte fase',
    eventType: {
      ...EVENT_TYPES_ZORG,
      MDO: 'Teamoverleg',
      Evaluatie: 'Terugblik',
      Incident: 'Voorval',
    },
    eventStatus: { gebeurd: 'Gebeurd', gepland: 'Gepland', verwacht: 'Verwacht' },
    phaseStatus: { afgerond: 'Afgerond', huidig: 'Huidige fase', verwacht: 'Verwacht' },
  },
}
