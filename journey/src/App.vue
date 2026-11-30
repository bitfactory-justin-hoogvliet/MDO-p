<script setup lang="ts">
import { storeToRefs } from 'pinia'
import JourneyPage from '@/JourneyPage.vue'
import LoadState from '@/components/shared/LoadState.vue'
import { useJourneyStore } from '@/stores/journey'

const journeyStore = useJourneyStore()
const { data, status, error, errorDetails } = storeToRefs(journeyStore)

// The one and only API call; switching variant or audience never fetches again.
void journeyStore.load()
</script>

<template>
  <JourneyPage v-if="status === 'ready' && data" :journey="data" />
  <LoadState
    v-else
    :status="status"
    :error="error"
    :details="errorDetails"
    @retry="journeyStore.load()"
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
</style>
