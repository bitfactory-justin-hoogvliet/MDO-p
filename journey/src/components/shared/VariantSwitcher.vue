<script setup lang="ts">
import { VARIANT_LABELS } from '@/lib/labels'
import { useSettingsStore, VARIANTS, type Variant } from '@/stores/settings'

const settings = useSettingsStore()

/** Simple line icons (24×24 viewBox). */
const ICONS: Record<Variant, string> = {
  boek: 'M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2V5Zm16 0a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2V5Z',
  tijdlijn:
    'M3 12h18M7 12V8m5 4v6m5-6V7M7 8a1 1 0 1 0 0-.01M12 18a1 1 0 1 0 0-.01M17 7a1 1 0 1 0 0-.01',
  dashboard: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
}
</script>

<template>
  <nav class="variant-switcher" aria-label="Kies een demo-variant">
    <button
      v-for="variant in VARIANTS"
      :key="variant"
      type="button"
      :aria-pressed="settings.variant === variant"
      :title="VARIANT_LABELS[variant].description"
      @click="settings.variant = variant"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path :d="ICONS[variant]" />
      </svg>
      <span class="label">{{ VARIANT_LABELS[variant].label }}</span>
    </button>
  </nav>
</template>

<style scoped>
.variant-switcher {
  position: fixed;
  right: var(--space-4);
  bottom: var(--space-4);
  z-index: 50;
  display: flex;
  gap: 2px;
  padding: 3px;
  background: rgb(255 255 255 / 85%);
  backdrop-filter: blur(8px);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  box-shadow: var(--shadow-raised);
  opacity: 0.75;
  transition: opacity 0.2s;
}

.variant-switcher:hover,
.variant-switcher:focus-within {
  opacity: 1;
}

button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  border: 0;
  background: transparent;
  border-radius: 999px;
  padding: 6px 10px;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  cursor: pointer;
}

button:hover {
  color: var(--color-text);
}

button[aria-pressed='true'] {
  background: var(--color-accent);
  color: #fff;
}

svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* Subtle: only the active variant shows its name; others reveal it on hover/focus. */
button:not([aria-pressed='true']) .label {
  display: none;
}

.variant-switcher:hover .label,
.variant-switcher:focus-within .label {
  display: inline;
}

@media (hover: none) {
  .variant-switcher {
    opacity: 1;
  }
}
</style>
