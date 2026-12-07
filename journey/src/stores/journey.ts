import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { fetchPatientData } from '@/api/flow'
import { fetchDemoData, JourneyFetchError } from '@/api/journey'
import type { FieldStatus, JourneyResponse } from '@/api/types'
import {
  fieldStatus as statusInJourney,
  valueStatus as valueStatusInJourney,
  type TrackedField,
} from '@/lib/availability'
import { checkJourneyData, type DataIssue } from '@/lib/dataCheck'

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

/** Where the journey comes from: the AI flow (button) or the local demo data (/demo-data). */
export type JourneySource = 'flow' | 'demo'

/** How to fetch the raw data per source, and how to name the source in messages. */
const loaders: Record<JourneySource, { fetch: () => Promise<unknown>; name: string }> = {
  flow: { fetch: fetchPatientData, name: 'De AI-flow' },
  demo: { fetch: () => fetchDemoData(), name: 'De demodata' },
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
  /** Parts of the data that were left out or adjusted while loading (see lib/dataCheck). */
  const issues = ref<DataIssue[]>([])

  let pending: Promise<void> | null = null

  function load(from: JourneySource): Promise<void> {
    // Concurrent and repeated calls share one fetch; only after an error is there a new one.
    if (pending && status.value !== 'error') return pending

    source.value = from
    status.value = 'loading'
    error.value = null
    errorDetails.value = []
    issues.value = []

    pending = fetchAndCheck(from)
    return pending
  }

  async function fetchAndCheck(from: JourneySource): Promise<void> {
    const loader = loaders[from]
    try {
      const body = await loader.fetch()
      // Check the content: empty or broken parts are left out and listed, the rest is loaded.
      const checked = checkJourneyData(body, loader.name)
      data.value = checked.journey
      issues.value = checked.issues
      status.value = 'ready'
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Er ging iets mis bij het ophalen.'
      errorDetails.value = e instanceof JourneyFetchError ? e.details : []
      status.value = 'error'
    }
  }

  /** Whether a field came filled, empty or not at all from the source (see lib/availability). */
  function fieldStatus(path: TrackedField): FieldStatus {
    return data.value ? statusInJourney(data.value, path) : 'gevuld'
  }

  /** Status of one item's value, e.g. the decisions of a single event. */
  function valueStatus(path: TrackedField, value: unknown): FieldStatus {
    return data.value ? valueStatusInJourney(data.value, path, value) : 'gevuld'
  }

  return { data, source, status, error, errorDetails, issues, load, fieldStatus, valueStatus }
})
