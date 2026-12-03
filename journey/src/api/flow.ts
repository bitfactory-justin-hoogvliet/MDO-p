import { JourneyFetchError, parseJourney } from './journey'
import type { JourneyResponse } from './types'

/**
 * Call to the AI flow. The browser posts to the local proxy path; the Vite server forwards
 * it to AI_FLOW_URL and adds the x-api-key header (see vite.config.ts). The key itself
 * never reaches the browser.
 */
export const FLOW_URL = '/api/flow'

/** What the button sends to the flow. Adjust once the agreement with the flow is known. */
export const PATIENT_DATA_INPUT = 'hello world!'

export interface FlowRequest {
  output_type: 'chat'
  input_type: 'text'
  input_value: string
  session_id: string
}

/**
 * The raw answer of the flow. The structure follows later; until then it stays `unknown`
 * so nothing relies on a shape that has not been agreed yet.
 */
export type FlowResponse = unknown

/** POST a message to the flow. Throws a JourneyFetchError with a readable Dutch message. */
export async function sendFlowMessage(
  inputValue: string,
  sessionId: string = crypto.randomUUID(),
): Promise<FlowResponse> {
  const payload: FlowRequest = {
    output_type: 'chat',
    input_type: 'text',
    input_value: inputValue,
    session_id: sessionId,
  }

  const options: RequestInit = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  }

  let response: Response
  try {
    response = await fetch(FLOW_URL, options)
  } catch {
    throw new JourneyFetchError('De AI-flow kon niet worden bereikt: geen verbinding met de API.')
  }

  // Read the body once as text, so both a JSON error and a plain-text error can be shown.
  let text: string
  try {
    text = await response.text()
  } catch {
    throw new JourneyFetchError('Het antwoord van de AI-flow kon niet worden gelezen.')
  }

  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      if (response.ok) throw new JourneyFetchError('De AI-flow gaf geen geldige JSON terug.')
    }
  }

  if (!response.ok) {
    const status = `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`
    const reason = errorMessage(body, text)
    throw new JourneyFetchError(
      `De AI-flow gaf een fout (${status})${reason ? `: ${reason}` : '.'}`,
    )
  }

  return body
}

/**
 * Fetch the patient's journey through the AI flow. The answer goes through the same
 * parseJourney() as the demo data.
 */
export async function fetchPatientJourney(): Promise<JourneyResponse> {
  return parseJourney(await sendFlowMessage(PATIENT_DATA_INPUT), 'De AI-flow')
}

/** Best-effort message from an error body: { error }, { detail } or { message }, else the text. */
function errorMessage(body: unknown, text: string): string {
  if (body && typeof body === 'object') {
    for (const key of ['error', 'detail', 'message'] as const) {
      const value = (body as Record<string, unknown>)[key]
      if (typeof value === 'string' && value) return value
    }
  }
  return text.length > 300 ? `${text.slice(0, 300)}…` : text
}
