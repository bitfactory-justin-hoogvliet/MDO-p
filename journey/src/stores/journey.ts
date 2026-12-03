import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { fetchPatientJourney } from '@/api/flow'
import { fetchJourney, JourneyFetchError } from '@/api/journey'
import type { FieldStatus, JourneyResponse } from '@/api/types'
import {
  fieldStatus as statusInJourney,
  valueStatus as valueStatusInJourney,
  type TrackedField,
} from '@/lib/availability'

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

/** Where the journey comes from: the AI flow (button) or the local demo data (/demo-data). */
export type JourneySource = 'flow' | 'demo'

const loaders: Record<JourneySource, () => Promise<JourneyResponse>> = {
  flow: fetchPatientJourney,
  demo: () => fetchJourney(),
}

/**
 * Holds the journey for the whole app. Nothing is fetched until load() is called.
 * Concurrent load() calls share the same promise, and a loaded journey is never fetched again.
 * Only after an error does load() try again.
 */
export const useJourneyStore = defineStore('journey', () => {
  const data = shallowRef<JourneyResponse | null>(null)
  const source = ref<JourneySource | null>(null)
  const status = ref<LoadStatus>('idle')
  const error = ref<string | null>(null)
  const errorDetails = ref<string[]>([])

  let pending: Promise<void> | null = null

  function load(from: JourneySource): Promise<void> {
    if (pending) return pending

    source.value = from
    status.value = 'loading'
    error.value = null
    errorDetails.value = []

    pending = loaders[from]()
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

  /** Whether a field came filled, empty or not at all from the source (see lib/availability). */
  function fieldStatus(path: TrackedField): FieldStatus {
    return data.value ? statusInJourney(data.value, path) : 'gevuld'
  }

  /** Status of one item's value, e.g. the decisions of a single event. */
  function valueStatus(path: TrackedField, value: unknown): FieldStatus {
    return data.value ? valueStatusInJourney(data.value, path, value) : 'gevuld'
  }

  return { data, source, status, error, errorDetails, load, fieldStatus, valueStatus }
})
