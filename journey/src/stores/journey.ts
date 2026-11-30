import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { fetchJourney, JourneyFetchError } from '@/api/journey'
import type { JourneyResponse } from '@/api/types'

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * Holds the journey for the whole app. The API is called exactly once:
 * concurrent load() calls share the same promise, and a loaded journey is never fetched again.
 * Only after an error does load() try again.
 */
export const useJourneyStore = defineStore('journey', () => {
  const data = shallowRef<JourneyResponse | null>(null)
  const status = ref<LoadStatus>('idle')
  const error = ref<string | null>(null)
  const errorDetails = ref<string[]>([])

  let pending: Promise<void> | null = null

  function load(): Promise<void> {
    if (pending) return pending

    status.value = 'loading'
    error.value = null
    errorDetails.value = []

    pending = fetchJourney()
      .then((journey) => {
        data.value = journey
        status.value = 'ready'
      })
      .catch((e: unknown) => {
        error.value = e instanceof Error ? e.message : 'Er ging iets mis bij het ophalen.'
        errorDetails.value = e instanceof JourneyFetchError ? e.details : []
        status.value = 'error'
        pending = null // allow a retry
      })

    return pending
  }

  return { data, status, error, errorDetails, load }
})
