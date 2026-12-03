import { normalizeJourney, unwrapFlowResponse } from './normalize'
import type { JourneyResponse } from './types'
import { validateJourney } from './validate'

/** The local demo data in public/mock, shown on /demo-data. */
export const DEMO_JOURNEY_URL = `${import.meta.env.BASE_URL}mock/journey.json`

export class JourneyFetchError extends Error {
  constructor(
    message: string,
    readonly details: string[] = [],
  ) {
    super(message)
    this.name = 'JourneyFetchError'
  }
}

/** Check a body against the contract. Throws a JourneyFetchError listing every problem. */
export function toJourney(body: unknown, source = 'De API'): JourneyResponse {
  const problems = validateJourney(body)
  if (problems.length > 0) {
    throw new JourneyFetchError(
      `${source} gaf een journey terug die niet aan het contract voldoet.`,
      problems,
    )
  }
  return body as JourneyResponse
}

/**
 * The one way an answer becomes a journey, for the AI flow and the demo data alike: find the
 * journey in the answer, record what is filled, empty or not fetched, fill the gaps and check
 * the contract.
 */
export function parseJourney(body: unknown, source = 'De API'): JourneyResponse {
  const found = unwrapFlowResponse(body)
  if (!found) {
    const keys = body && typeof body === 'object' ? Object.keys(body).join(', ') : typeof body
    throw new JourneyFetchError(`${source} gaf geen patiëntdata terug.`, [
      `Geen object met "client" gevonden. Bovenste velden in het antwoord: ${keys || '(geen)'}.`,
    ])
  }
  return toJourney(normalizeJourney(found), source)
}

/** GET a journey as JSON (the demo data). Throws a JourneyFetchError with a readable Dutch message. */
export async function fetchJourney(url: string = DEMO_JOURNEY_URL): Promise<JourneyResponse> {
  let response: Response
  try {
    response = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } })
  } catch {
    throw new JourneyFetchError('De journey kon niet worden opgehaald: geen verbinding met de API.')
  }
  if (!response.ok) {
    throw new JourneyFetchError(
      `De journey kon niet worden opgehaald (HTTP ${response.status} ${response.statusText}).`,
    )
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new JourneyFetchError('De API gaf geen geldige JSON terug.')
  }

  return parseJourney(body, 'De demodata')
}
