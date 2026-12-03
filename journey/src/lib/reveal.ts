import { ref, watch, type Directive } from 'vue'

/**
 * Lazy loading of the page blocks. A block with v-reveal first shows a shimmering skeleton
 * (see .reveal in App.vue); its content fades in once the block is on screen and the gate is open.
 * The gate stays closed while the loading screen is visible, so the blocks fill in after it,
 * one after the other, instead of all at once behind it.
 */
const gateOpen = ref(false)

export function openRevealGate(): void {
  gateOpen.value = true
}

export function closeRevealGate(): void {
  gateOpen.value = false
}

/** Blocks that come into view together are revealed one after another. */
const STAGGER_MS = 90
const MAX_STAGGER_STEPS = 8
let batchCount = 0
let batchTimer: ReturnType<typeof setTimeout> | undefined

function nextDelay(): number {
  const delay = Math.min(batchCount, MAX_STAGGER_STEPS) * STAGGER_MS
  batchCount++
  clearTimeout(batchTimer)
  batchTimer = setTimeout(() => (batchCount = 0), 200)
  return delay
}

function reveal(el: HTMLElement): void {
  el.style.setProperty('--reveal-delay', `${nextDelay()}ms`)
  el.classList.add('is-revealed')
}

interface RevealState {
  observer?: IntersectionObserver
  stopWatch?: () => void
}
const states = new WeakMap<HTMLElement, RevealState>()

export const vReveal: Directive<HTMLElement> = {
  mounted(el) {
    el.classList.add('reveal')
    const state: RevealState = {}
    states.set(el, state)

    const observe = () => {
      if (typeof IntersectionObserver === 'undefined') return reveal(el)
      state.observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            reveal(el)
            state.observer?.disconnect()
          }
        },
        // Start a little before the block scrolls into view.
        { rootMargin: '0px 0px 80px 0px' },
      )
      state.observer.observe(el)
    }

    state.stopWatch = watch(
      gateOpen,
      (open) => {
        if (!open) return
        observe()
        // Deferred: the watcher may still be registering when it fires immediately.
        queueMicrotask(() => state.stopWatch?.())
      },
      { immediate: true },
    )
  },
  unmounted(el) {
    const state = states.get(el)
    state?.observer?.disconnect()
    state?.stopWatch?.()
    states.delete(el)
  },
}
