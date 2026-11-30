import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { WORDING } from '@/lib/wording'

export const VARIANTS = ['boek', 'tijdlijn', 'dashboard'] as const
export type Variant = (typeof VARIANTS)[number]

export const AUDIENCES = ['zorg', 'familie'] as const
export type Audience = (typeof AUDIENCES)[number]

const STORAGE_KEY = 'patientjourney.settings'

interface SavedSettings {
  variant?: Variant
  audience?: Audience
  prepOpen?: boolean
}

/**
 * Global UI choices: which variant is shown, for whom, and whether the MDO preparation block is
 * expanded. Survives a reload via localStorage.
 */
export const useSettingsStore = defineStore('settings', () => {
  const saved = readSaved()
  const variant = ref<Variant>(saved.variant ?? 'boek')
  const audience = ref<Audience>(saved.audience ?? 'zorg')
  /** Whether the MDO preparation block is expanded. */
  const prepOpen = ref<boolean>(saved.prepOpen ?? true)

  const isFamily = computed(() => audience.value === 'familie')
  /** Fixed app texts for the current audience (plain words for the family). */
  const wording = computed(() => WORDING[audience.value])

  watch([variant, audience, prepOpen], ([v, a, p]) =>
    writeSaved({ variant: v, audience: a, prepOpen: p }),
  )

  return { variant, audience, prepOpen, isFamily, wording }
})

function readSaved(): SavedSettings {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, unknown>
    return {
      variant: VARIANTS.find((v) => v === parsed.variant),
      audience: AUDIENCES.find((a) => a === parsed.audience),
      prepOpen: typeof parsed.prepOpen === 'boolean' ? parsed.prepOpen : undefined,
    }
  } catch {
    return {}
  }
}

function writeSaved(settings: SavedSettings): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Storage unavailable (private mode, blocked): the choice simply isn't remembered.
  }
}
