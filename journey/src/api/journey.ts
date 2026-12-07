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

/**
 * GET the demo data as JSON. Throws a JourneyFetchError with a readable Dutch message.
 * The content is checked by the store (see lib/dataCheck.ts).
 */
export async function fetchDemoData(url: string = DEMO_JOURNEY_URL): Promise<unknown> {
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

  try {
    return (await response.json()) as unknown
  } catch {
    throw new JourneyFetchError('De API gaf geen geldige JSON terug.')
  }
}
