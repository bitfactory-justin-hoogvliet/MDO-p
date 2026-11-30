import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { CarePlanItem, JourneyEvent, Measurement, Phase } from '@/api/types'

/** Everything the side panel can show. */
export type Detail =
  | { kind: 'event'; event: JourneyEvent }
  | { kind: 'phase'; phase: Phase }
  | { kind: 'measurement'; measurement: Measurement }
  | { kind: 'carePlanItem'; item: CarePlanItem }
  | { kind: 'carePlan' }
  | { kind: 'client' }
  | { kind: 'changes' }
  | { kind: 'actions' }
  | { kind: 'lifeStory' }

/**
 * The one side panel of the app. Any component (prep block, views, tiles) opens details here,
 * so there is never more than one panel on screen.
 */
export const useDetailStore = defineStore('detail', () => {
  const current = shallowRef<Detail | null>(null)

  function open(detail: Detail): void {
    current.value = detail
  }

  function close(): void {
    current.value = null
  }

  /** True when the panel shows this event, phase or care-plan item (for highlighting). */
  function isOpen(kind: 'event' | 'phase' | 'carePlanItem', id: string): boolean {
    const d = current.value
    if (!d || d.kind !== kind) return false
    if (d.kind === 'event') return d.event.id === id
    if (d.kind === 'phase') return d.phase.id === id
    if (d.kind === 'carePlanItem') return d.item.id === id
    return false
  }

  return { current, open, close, isOpen }
})
