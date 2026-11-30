import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import mock from '../public/mock/journey.json'
import { nextTick } from 'vue'
import type { JourneyEvent } from '@/api/types'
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

  it('calls the API only once, even with concurrent and repeated loads', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(mock))
    vi.stubGlobal('fetch', fetchMock)
    const store = useJourneyStore()

    await Promise.all([store.load(), store.load(), store.load()])
    await store.load()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]).toEqual([
      expect.stringContaining('mock/journey.json'),
      expect.objectContaining({ method: 'GET' }),
    ])
    expect(store.status).toBe('ready')
    expect(store.data?.client.name).toBe('Mevr. A. de Vries')
  })

  it('shows a readable error and allows a retry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'x' }, 503))
      .mockResolvedValueOnce(jsonResponse(mock))
    vi.stubGlobal('fetch', fetchMock)
    const store = useJourneyStore()

    await store.load()
    expect(store.status).toBe('error')
    expect(store.error).toContain('HTTP 503')

    await store.load()
    expect(store.status).toBe('ready')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('rejects a response that does not match the contract', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ client: {} })),
    )
    const store = useJourneyStore()

    await store.load()
    expect(store.status).toBe('error')
    expect(store.errorDetails.length).toBeGreaterThan(0)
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
