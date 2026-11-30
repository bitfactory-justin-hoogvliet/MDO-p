<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  eyebrow: string
  title: string
  /** Changes whenever the content changes, so focus moves to the new content. */
  contentKey: string
}>()

const emit = defineEmits<{ close: [] }>()

const closeButton = ref<HTMLButtonElement | null>(null)
const body = ref<HTMLElement | null>(null)

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close')
}

function focusPanel(): void {
  body.value?.scrollTo({ top: 0 })
  closeButton.value?.focus({ preventScroll: true })
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  focusPanel()
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
watch(
  () => props.contentKey,
  () => nextTick(focusPanel),
)
</script>

<template>
  <aside class="detail-panel" role="dialog" aria-modal="false" aria-labelledby="detail-title">
    <header>
      <div>
        <p class="eyebrow">{{ eyebrow }}</p>
        <h2 id="detail-title">{{ title }}</h2>
      </div>
      <button
        ref="closeButton"
        type="button"
        class="close"
        aria-label="Details sluiten"
        @click="emit('close')"
      >
        ×
      </button>
    </header>
    <div ref="body" class="body">
      <slot />
    </div>
  </aside>
</template>

<style scoped>
.detail-panel {
  position: fixed;
  z-index: 60;
  top: var(--space-4);
  right: var(--space-4);
  bottom: var(--space-4);
  width: min(440px, calc(100vw - var(--space-6)));
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-raised);
  animation: slide-in 0.18s ease-out;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4) var(--space-3) var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.eyebrow {
  margin: 0 0 var(--space-1);
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

h2 {
  font-family: var(--font-serif);
  font-size: 1.375rem;
  font-weight: 500;
}

.close {
  flex: none;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: var(--color-surface-muted);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
}

.close:hover {
  background: var(--color-border);
}

.body {
  overflow-y: auto;
  padding: var(--space-4) var(--space-5) var(--space-5);
}

@keyframes slide-in {
  from {
    transform: translateX(24px);
    opacity: 0;
  }
}

/* Narrow screens: a bottom sheet. */
@media (width < 700px) {
  .detail-panel {
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    max-height: 80vh;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    animation-name: slide-up;
  }

  @keyframes slide-up {
    from {
      transform: translateY(24px);
      opacity: 0;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .detail-panel {
    animation: none;
  }
}
</style>
