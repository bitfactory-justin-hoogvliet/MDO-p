import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import mock from '../public/mock/journey.json'
import flowJourney from './fixtures/flow-journey.json'
import { nextTick } from 'vue'
import type { JourneyEvent } from '@/api/types'
import { isDemoPath } from '@/lib/route'
import { useJourneyStore } from '@/stores/journey'
import { useSettingsStore } from '@/stores/settings'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('journey store', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => vi.unstubAllGlobals())

  it('fetches nothing until load() is called', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const store = useJourneyStore()

    expect(store.status).toBe('idle')
    expect(store.data).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('demo: loads the local mock only once, even with concurrent and repeated loads', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(mock))
    vi.stubGlobal('fetch', fetchMock)
    const store = useJourneyStore()

    await Promise.all([store.load('demo'), store.load('demo'), store.load('demo')])
    await store.load('demo')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]).toEqual([
      expect.stringContaining('mock/journey.json'),
      expect.objectContaining({ method: 'GET' }),
    ])
    expect(store.source).toBe('demo')
    expect(store.status).toBe('ready')
    expect(store.data?.client.name).toBe('Mevr. A. de Vries')
  })

  it('flow: posts the payload to the proxy, without an API key in the browser', async () => {
    const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
      jsonResponse(mock),
    )
    vi.stubGlobal('fetch', fetchMock)
    const store = useJourneyStore()

    await store.load('flow')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/flow')
    expect(init.method).toBe('POST')
    expect(init.headers).not.toHaveProperty('x-api-key')
    expect(JSON.parse(init.body as string)).toEqual({
      output_type: 'chat',
      input_type: 'text',
      input_value: expect.any(String),
      session_id: expect.any(String),
    })
    expect(store.source).toBe('flow')
    expect(store.status).toBe('ready')
  })

  it('flow: loads the journey from a Langflow answer with gaps', async () => {
    const envelope = {
      outputs: [{ outputs: [{ results: { message: { text: JSON.stringify(flowJourney) } } }] }],
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse(envelope)),
    )
    const store = useJourneyStore()

    await store.load('flow')
    expect(store.error).toBeNull()
    expect(store.status).toBe('ready')
    expect(store.data?.client.name).toBe('Dhr. J. Pietersen')
    expect(store.data?.carePlan.items).toEqual([])
    expect(store.data?.meta?.demoData).toBe(true)
  })

  it('flow: explains when the answer holds no patient data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ outputs: [{ text: 'Ik weet het niet.' }] })),
    )
    const store = useJourneyStore()

    await store.load('flow')
    expect(store.status).toBe('error')
    expect(store.error).toContain('geen patiëntdata')
    expect(store.errorDetails[0]).toContain('outputs')
  })

  it('flow: shows the error message of the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ detail: 'Flow niet gevonden' }, 404)),
    )
    const store = useJourneyStore()

    await store.load('flow')
    expect(store.status).toBe('error')
    expect(store.error).toContain('HTTP 404')
    expect(store.error).toContain('Flow niet gevonden')
  })

  it('flow: shows a readable error when there is no connection', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )
    const store = useJourneyStore()

    await store.load('flow')
    expect(store.status).toBe('error')
    expect(store.error).toContain('geen verbinding')
  })

  it('shows a readable error and allows a retry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'x' }, 503))
      .mockResolvedValueOnce(jsonResponse(mock))
    vi.stubGlobal('fetch', fetchMock)
    const store = useJourneyStore()

    await store.load('demo')
    expect(store.status).toBe('error')
    expect(store.error).toContain('HTTP 503')

    await store.load('demo')
    expect(store.status).toBe('ready')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('loads a response with broken parts and lists what was left out', async () => {
    const broken = {
      ...mock,
      events: [...mock.events, { ...mock.events[0], id: 'kapot', date: 'x' }],
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse(broken)),
    )
    const store = useJourneyStore()

    await store.load('flow')
    expect(store.status).toBe('ready')
    expect(store.data?.events).toHaveLength(mock.events.length)
    expect(store.issues).toEqual([
      expect.objectContaining({ path: `events[${mock.events.length}]`, fix: 'Niet getoond.' }),
    ])
  })
})

describe('demo deep link', () => {
  it('recognises /demo-data, also under a sub path or with a trailing slash', () => {
    expect(isDemoPath('/demo-data')).toBe(true)
    expect(isDemoPath('/demo-data/')).toBe(true)
    expect(isDemoPath('/journey/demo-data')).toBe(true)
    expect(isDemoPath('/')).toBe(false)
    expect(isDemoPath('/demo')).toBe(false)
  })
})

describe('settings store', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => vi.unstubAllGlobals())

  function stubStorage(initial: Record<string, string> = {}) {
    const items = new Map(Object.entries(initial))
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => void items.set(k, v),
    })
    return items
  }

  it('restores a saved choice and ignores invalid values', () => {
    stubStorage({
      'patientjourney.settings': JSON.stringify({ variant: 'dashboard', audience: 'iets' }),
    })
    const settings = useSettingsStore()
    expect(settings.variant).toBe('dashboard')
    expect(settings.audience).toBe('zorg')
  })

  it('saves a new choice', async () => {
    const items = stubStorage()
    const settings = useSettingsStore()

    settings.variant = 'tijdlijn'
    settings.audience = 'familie'
    settings.prepOpen = false
    await nextTick()

    expect(JSON.parse(items.get('patientjourney.settings') ?? '{}')).toEqual({
      variant: 'tijdlijn',
      audience: 'familie',
      prepOpen: false,
    })
  })
})

describe('detail store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('keeps one open detail at a time', async () => {
    const { useDetailStore } = await import('@/stores/detail')
    const detail = useDetailStore()
    const event = mock.events[0] as JourneyEvent

    detail.open({ kind: 'event', event })
    expect(detail.isOpen('event', event.id)).toBe(true)

    detail.open({ kind: 'carePlan' })
    expect(detail.isOpen('event', event.id)).toBe(false)
    expect(detail.current?.kind).toBe('carePlan')

    detail.close()
    expect(detail.current).toBeNull()
  })
})
