import type { JourneyResponse } from './types'
import { validateJourney } from './validate'

/** The real API when VITE_JOURNEY_URL is set, otherwise the mock in public/mock. */
export const JOURNEY_URL: string =
  import.meta.env.VITE_JOURNEY_URL || `${import.meta.env.BASE_URL}mock/journey.json`

export class JourneyFetchError extends Error {
  constructor(
    message: string,
    readonly details: string[] = [],
  ) {
    super(message)
    this.name = 'JourneyFetchError'
  }
}

/** GET the full journey. Throws a JourneyFetchError with a readable Dutch message. */
export async function fetchJourney(url: string = JOURNEY_URL): Promise<JourneyResponse> {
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

  const problems = validateJourney(body)
  if (problems.length > 0) {
    throw new JourneyFetchError(
      'De API gaf een journey terug die niet aan het contract voldoet.',
      problems,
    )
  }
  return body as JourneyResponse
}
