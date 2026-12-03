<script setup lang="ts">
import { LOGO_ARC, LOGO_DOT, LOGO_SMILE, LOGO_STROKE, LOGO_TILE, LOGO_VIEWBOX } from '@/lib/logo'

withDefaults(defineProps<{ size?: number }>(), { size: 32 })
</script>

<template>
  <svg
    class="brand-logo"
    :viewBox="LOGO_VIEWBOX"
    :width="size"
    :height="size"
    role="img"
    aria-label="Logo"
  >
    <path :d="LOGO_TILE" class="tile" />
    <path :d="LOGO_ARC" class="arc" :stroke-width="LOGO_STROKE" />
    <circle v-bind="LOGO_DOT" class="dot" />
    <path :d="LOGO_SMILE" class="smile" :stroke-width="LOGO_STROKE" />
  </svg>
</template>

<style scoped>
.brand-logo {
  display: block;
  flex: none;
}

.tile {
  fill: var(--color-accent);
}

.arc,
.smile {
  fill: none;
  stroke-linecap: round;
}

.arc {
  stroke: #fff;
}

.smile {
  stroke: var(--care-4);
}

.dot {
  fill: var(--care-4);
}
</style>
