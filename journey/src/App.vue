<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { ref, watch } from 'vue'
import JourneyPage from '@/JourneyPage.vue'
import LoadState from '@/components/shared/LoadState.vue'
import LoadingScreen from '@/components/shared/LoadingScreen.vue'
import { closeRevealGate, openRevealGate } from '@/lib/reveal'
import { isDemoPath } from '@/lib/route'
import { useJourneyStore, type JourneySource } from '@/stores/journey'

const journeyStore = useJourneyStore()
const { data, status, error, errorDetails } = storeToRefs(journeyStore)

/**
 * /demo-data shows the local demo data straight away. Everywhere else nothing is fetched
 * and nothing is shown until the user presses "Patiëntdata ophalen".
 */
const source: JourneySource = isDemoPath(window.location.pathname) ? 'demo' : 'flow'
if (source === 'demo') void journeyStore.load('demo')

/**
 * The loading screen stays until its exit is over, also after the data has arrived. The page
 * mounts underneath it; its blocks fill in (lazy, see lib/reveal.ts) once the exit starts.
 */
const loaderVisible = ref(status.value === 'loading')
watch(status, (s) => {
  if (s !== 'loading') return
  closeRevealGate()
  loaderVisible.value = true
})
</script>

<template>
  <JourneyPage v-if="status === 'ready' && data" :journey="data" />
  <LoadState
    v-else-if="status === 'idle' || status === 'error'"
    :status="status"
    :error="error"
    :details="errorDetails"
    @load="journeyStore.load(source)"
  />
  <LoadingScreen
    v-if="loaderVisible"
    :done="status !== 'loading'"
    @leaving="openRevealGate"
    @finished="loaderVisible = false"
  />
</template>

<style>
/* Global design tokens. Components use these in their own <style scoped> blocks. */
:root {
  --color-bg: #f6f4ef;
  --color-surface: #ffffff;
  --color-surface-muted: #faf8f4;
  --color-text: #1f2933;
  --color-text-muted: #5b6670;
  --color-border: #e2ddd3;
  --color-accent: #2f5d8a;
  --color-accent-soft: #e6eef6;
  --color-now: #c2410c;
  --color-danger: #b3261e;
  --color-proposal: #8a5a00;
  --color-proposal-soft: #fdf3dc;

  --care-1: #cfe3d4;
  --care-2: #a9d0b4;
  --care-3: #f2d49b;
  --care-4: #ec9f73;
  --care-5: #c96a6a;

  --font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  --font-serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  --radius-sm: 6px;
  --radius: 10px;
  --radius-lg: 16px;
  --shadow: 0 1px 2px rgb(31 41 51 / 6%), 0 4px 12px rgb(31 41 51 / 6%);
  --shadow-raised: 0 4px 20px rgb(31 41 51 / 14%);

  --content-width: 1180px;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
}

body {
  background: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

h1,
h2,
h3,
h4 {
  line-height: 1.25;
  margin: 0;
}

button {
  font: inherit;
  color: inherit;
}

:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
/* ---------- Lazy loading of blocks (v-reveal, see lib/reveal.ts) ---------- */

/* Until revealed, a block shows a shimmering skeleton and its content is hidden. */
.reveal {
  position: relative;
  --skeleton: color-mix(in srgb, var(--color-border) 70%, transparent);
}

.reveal > * {
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity 0.55s ease var(--reveal-delay, 0ms),
    transform 0.65s cubic-bezier(0.2, 0.7, 0.2, 1) var(--reveal-delay, 0ms);
}

.reveal::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
  pointer-events: none;
  background:
    linear-gradient(100deg, transparent 30%, rgb(255 255 255 / 65%) 50%, transparent 70%) 0 0 / 220%
      100%,
    linear-gradient(var(--skeleton) 0 0) 16px 18px / 38% 10px no-repeat,
    linear-gradient(var(--skeleton) 0 0) 16px 42px / 72% 10px no-repeat,
    linear-gradient(var(--skeleton) 0 0) 16px 62px / 56% 10px no-repeat,
    var(--color-surface);
  animation: skeleton-shimmer 1.3s linear infinite;
  transition: opacity 0.45s ease var(--reveal-delay, 0ms);
}

.reveal.is-revealed > * {
  opacity: 1;
  transform: none;
}

.reveal.is-revealed::after {
  opacity: 0;
  animation: none;
}

@keyframes skeleton-shimmer {
  from {
    background-position:
      120% 0,
      16px 18px,
      16px 42px,
      16px 62px,
      0 0;
  }
  to {
    background-position:
      -120% 0,
      16px 18px,
      16px 42px,
      16px 62px,
      0 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .reveal > *,
  .reveal::after {
    transition: none;
    transform: none;
  }

  .reveal::after {
    animation: none;
  }
}
</style>
