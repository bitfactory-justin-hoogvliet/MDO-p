<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { LOGO_ARC, LOGO_DOT, LOGO_SMILE, LOGO_STROKE, LOGO_TILE, LOGO_VIEWBOX } from '@/lib/logo'

/**
 * Loading screen while the journey is fetched. In the app's own colours: the logo as a 3D object
 * in the centre (its parts at different depths), heartbeat rings and shapes in the logo's style
 * that fly out of the screen towards the viewer, and the heartbeat line with the current step.
 * When the data is there it does not stop abruptly: everything rushes towards the viewer and the
 * scene fades into the page, which has the same background.
 */
const props = withDefaults(
  defineProps<{
    /** True once loading has finished (with data or with an error). */
    done: boolean
    /** Shown at least this long, so a fast answer still gets a calm transition. */
    minDuration?: number
  }>(),
  { minDuration: 3000 },
)

const emit = defineEmits<{
  /** The exit has started: the page underneath may start revealing its blocks. */
  leaving: []
  /** The exit is over: remove the loading screen. */
  finished: []
}>()

const EXIT_MS = 1150

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const STEPS = [
  'Verbinding maken met het dossier',
  'Rapportages lezen',
  'Levensverhaal samenstellen',
  'MDO-verslagen ordenen',
  'Metingen in kaart brengen',
  'Tijdlijn opbouwen',
]

const phase = ref<'loading' | 'leaving'>('loading')
const stepIndex = ref(0)
const step = computed(() =>
  phase.value === 'leaving' ? 'Journey staat klaar' : STEPS[stepIndex.value % STEPS.length],
)

const timers: ReturnType<typeof setTimeout>[] = []
let stepTimer: ReturnType<typeof setInterval> | undefined
const startedAt = Date.now()

onMounted(() => {
  stepTimer = setInterval(() => stepIndex.value++, 1400)
})

function leave(): void {
  const wait = Math.max(0, (reducedMotion ? 600 : props.minDuration) - (Date.now() - startedAt))
  timers.push(
    setTimeout(() => {
      clearInterval(stepTimer)
      phase.value = 'leaving'
      emit('leaving')
      timers.push(setTimeout(() => emit('finished'), reducedMotion ? 300 : EXIT_MS))
    }, wait),
  )
}

watch(
  () => props.done,
  (done) => done && phase.value === 'loading' && leave(),
  { immediate: true },
)

onBeforeUnmount(() => {
  clearInterval(stepTimer)
  timers.forEach(clearTimeout)
})

/* ---------- The scene ---------- */

type Kind = 'arc' | 'smile' | 'dot' | 'cross' | 'ring' | 'pulse'
const KINDS: Kind[] = ['arc', 'dot', 'cross', 'smile', 'ring', 'pulse']
/** App colours: mostly the accent blue and the warm orange, with a little green. */
const COLOURS = [
  'var(--color-accent)',
  'var(--care-4)',
  'var(--color-accent)',
  'var(--care-4)',
  'var(--care-2)',
]

/** Small deterministic random, so the scene looks the same every time. */
function random(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const rnd = random(20261203)
const particles = Array.from({ length: 26 }, (_, i) => {
  const angle = rnd() * Math.PI * 2
  const radius = 110 + rnd() * 260
  const duration = 4.4 + rnd() * 3
  return {
    id: i,
    kind: KINDS[i % KINDS.length] as Kind,
    style: {
      '--c': COLOURS[Math.floor(rnd() * COLOURS.length)],
      '--x': `${Math.cos(angle) * radius}px`,
      '--y': `${Math.sin(angle) * radius * 0.7}px`,
      '--size': `${24 + rnd() * 24}px`,
      '--rx': (rnd() * 2 - 1).toFixed(2),
      '--ry': (rnd() * 2 - 1).toFixed(2),
      '--spin': `${(rnd() > 0.5 ? 1 : -1) * (120 + rnd() * 260)}deg`,
      '--duration': `${duration.toFixed(2)}s`,
      // Negative delay: the field is already in motion when the screen appears.
      '--delay': `${(-rnd() * duration).toFixed(2)}s`,
    },
  }
})

/** Layers of the tile behind the front one give the logo its thickness. */
const TILE_DEPTH = Array.from({ length: 7 }, (_, i) => ({
  id: i,
  style: { '--z': `${-(i + 1) * 2}px` },
}))
</script>

<template>
  <div
    class="loading-screen"
    :class="[phase, { 'reduced-motion': reducedMotion }]"
    role="status"
    aria-live="polite"
    :aria-busy="phase === 'loading'"
  >
    <div class="scene" aria-hidden="true">
      <div class="floor" />

      <div class="field">
        <div v-for="p in particles" :key="p.id" class="particle" :style="p.style">
          <svg viewBox="0 0 40 40">
            <path v-if="p.kind === 'arc'" d="M9 27A12 12 0 1 1 31 18" class="line" />
            <path v-else-if="p.kind === 'smile'" d="M7 19A13.5 13.5 0 0 0 33 21" class="line" />
            <circle v-else-if="p.kind === 'dot'" cx="20" cy="20" r="8" class="fill" />
            <path v-else-if="p.kind === 'cross'" d="M20 8V32M8 20H32" class="line" />
            <circle v-else-if="p.kind === 'ring'" cx="20" cy="20" r="12" class="line thin" />
            <polyline v-else points="3,22 12,22 15,14 20,31 24,9 28,22 37,22" class="line thin" />
          </svg>
        </div>
      </div>

      <div class="core">
        <span v-for="n in 3" :key="n" class="pulse-ring" :style="{ '--n': n - 1 }" />
        <div class="orbit"><span class="satellite" /></div>
        <span class="logo-shadow" />

        <div class="logo3d">
          <div class="logo-tilt">
            <svg
              v-for="layer in TILE_DEPTH"
              :key="layer.id"
              class="layer depth"
              :style="layer.style"
              :viewBox="LOGO_VIEWBOX"
            >
              <path :d="LOGO_TILE" />
            </svg>
            <svg class="layer tile" :viewBox="LOGO_VIEWBOX" style="--z: 0px; --order: 0">
              <path :d="LOGO_TILE" />
            </svg>
            <svg class="layer arc" :viewBox="LOGO_VIEWBOX" style="--z: 26px; --order: 1">
              <path :d="LOGO_ARC" :stroke-width="LOGO_STROKE" />
            </svg>
            <svg class="layer smile" :viewBox="LOGO_VIEWBOX" style="--z: 18px; --order: 2">
              <path :d="LOGO_SMILE" :stroke-width="LOGO_STROKE" />
            </svg>
            <svg class="layer dot" :viewBox="LOGO_VIEWBOX" style="--z: 38px; --order: 3">
              <circle v-bind="LOGO_DOT" />
            </svg>
          </div>
        </div>
      </div>
    </div>

    <div class="content">
      <p class="eyebrow">Patiëntjourney</p>
      <h1>Dossier wordt samengesteld</h1>

      <svg class="ecg" viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true">
        <path
          class="ecg-base"
          d="M0 26 H120 L132 26 L140 14 L148 38 L158 4 L168 44 L176 26 L190 26 L200 20 L212 26 H400"
        />
        <path
          class="ecg-trace"
          d="M0 26 H120 L132 26 L140 14 L148 38 L158 4 L168 44 L176 26 L190 26 L200 20 L212 26 H400"
          pathLength="100"
        />
      </svg>

      <Transition name="step" mode="out-in">
        <p :key="step" class="step">{{ step }}<span v-if="phase === 'loading'">…</span></p>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.loading-screen {
  position: fixed;
  inset: 0;
  z-index: 100;
  overflow: hidden;
  display: grid;
  place-items: center;
  color: var(--color-text);
  /* The page's own background, a little lighter in the middle: the scene fades into the page. */
  background: radial-gradient(
    ellipse at 50% 40%,
    #fdfcf9 0%,
    var(--color-bg) 55%,
    color-mix(in srgb, var(--color-bg) 88%, var(--color-border)) 100%
  );
  animation: screen-in 0.45s ease-out both;
}

/* ---------- 3D scene ---------- */

.scene {
  position: absolute;
  inset: 0;
  perspective: 900px;
  perspective-origin: 50% 40%;
  transform-style: preserve-3d;
}

/* A grid floor gliding towards the viewer gives the room depth. */
.floor {
  position: absolute;
  left: -50%;
  right: -50%;
  bottom: -30%;
  height: 90%;
  background-image:
    linear-gradient(color-mix(in srgb, var(--color-accent) 14%, transparent) 1px, transparent 1px),
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--color-accent) 14%, transparent) 1px,
      transparent 1px
    );
  background-size: 64px 64px;
  transform: rotateX(78deg);
  transform-origin: 50% 0;
  mask-image: linear-gradient(to bottom, transparent 0%, #000 35%, #000 65%, transparent 100%);
  animation: floor-glide 2.4s linear infinite;
  transition: opacity 0.6s ease;
}

.field,
.core {
  position: absolute;
  left: 50%;
  top: 40%;
  transform-style: preserve-3d;
}

.field {
  transition:
    transform 1.1s cubic-bezier(0.55, 0, 0.35, 1),
    opacity 1s ease;
}

/* Shapes in the logo's style, flying out of the screen. */
.particle {
  position: absolute;
  width: var(--size);
  height: var(--size);
  margin: calc(var(--size) / -2) 0 0 calc(var(--size) / -2);
  opacity: 0;
  filter: drop-shadow(0 6px 8px rgb(31 41 51 / 14%));
  will-change: transform, opacity;
  animation: fly-out var(--duration) cubic-bezier(0.4, 0, 0.9, 0.6) var(--delay) infinite;
}

.particle svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.particle .line {
  fill: none;
  stroke: var(--c);
  stroke-width: 5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.particle .thin {
  stroke-width: 3;
}

.particle .fill {
  fill: var(--c);
}

/* ---------- The logo in 3D ---------- */

.logo3d {
  position: absolute;
  left: -78px;
  top: -78px;
  width: 156px;
  height: 156px;
  transform-style: preserve-3d;
  transition:
    transform 1.1s cubic-bezier(0.55, 0, 0.35, 1),
    opacity 0.9s ease;
}

/* Slow tilt, so the parts at different depths move against each other. */
.logo-tilt {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  animation: logo-tilt 7s ease-in-out infinite alternate;
}

.layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  transform: translateZ(var(--z));
}

/* The parts arrive from deep in the screen and settle into the logo. */
.tile,
.arc,
.smile,
.dot {
  animation: assemble 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) calc(var(--order) * 0.14s) both;
}

.depth path {
  fill: color-mix(in srgb, var(--color-accent) 78%, #000);
}

.depth {
  animation: assemble 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.tile path {
  fill: var(--color-accent);
}

.arc path,
.smile path {
  fill: none;
  stroke-linecap: round;
}

.arc path {
  stroke: #fff;
  filter: drop-shadow(0 2px 3px rgb(0 0 0 / 25%));
}

.smile path {
  stroke: var(--care-4);
  filter: drop-shadow(0 2px 3px rgb(0 0 0 / 25%));
}

.dot circle {
  fill: var(--care-4);
  filter: drop-shadow(0 2px 3px rgb(0 0 0 / 25%));
}

/* Soft shadow under the floating logo. */
.logo-shadow {
  position: absolute;
  left: -70px;
  top: 92px;
  width: 140px;
  height: 22px;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgb(31 41 51 / 22%), transparent);
  animation: shadow-breathe 7s ease-in-out infinite alternate;
  transition: opacity 0.6s ease;
}

/* Heartbeat rings: they leave the logo and come out of the screen. */
.pulse-ring {
  position: absolute;
  left: -90px;
  top: -90px;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--color-accent) 45%, transparent);
  opacity: 0;
  animation: pulse-out 3.3s cubic-bezier(0.3, 0, 0.6, 1) calc(var(--n) * 1.1s) infinite;
}

.orbit {
  position: absolute;
  left: -175px;
  top: -175px;
  width: 350px;
  height: 350px;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--color-accent) 22%, transparent);
  transform-style: preserve-3d;
  animation: orbit 12s linear infinite;
  transition: opacity 0.6s ease;
}

.satellite {
  position: absolute;
  left: 50%;
  top: -6px;
  width: 12px;
  height: 12px;
  margin-left: -6px;
  border-radius: 50%;
  background: var(--care-4);
  box-shadow: 0 2px 6px rgb(31 41 51 / 20%);
}

/* ---------- Text ---------- */

.content {
  position: relative;
  z-index: 1;
  align-self: end;
  width: min(440px, calc(100% - 32px));
  margin-bottom: max(9vh, 40px);
  text-align: center;
  transition:
    opacity 0.5s ease,
    transform 0.5s ease;
}

.eyebrow {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
}

h1 {
  margin-top: var(--space-1);
  font-family: var(--font-serif);
  font-size: clamp(1.375rem, 3vw, 1.75rem);
  font-weight: 500;
}

.ecg {
  display: block;
  width: 100%;
  height: 40px;
  margin: var(--space-3) 0 var(--space-2);
  overflow: visible;
}

.ecg path {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ecg-base {
  stroke: color-mix(in srgb, var(--color-accent) 16%, transparent);
  stroke-width: 1.5;
}

.ecg-trace {
  stroke: var(--color-accent);
  stroke-width: 2.4;
  stroke-dasharray: 22 100;
  filter: drop-shadow(0 0 3px color-mix(in srgb, var(--color-accent) 45%, transparent));
  animation: ecg-trace 2.2s linear infinite;
}

.step {
  margin: 0;
  min-height: 1.5em;
  color: var(--color-text-muted);
  font-size: 0.9375rem;
}

.step-enter-active,
.step-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}

.step-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.step-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* ---------- Exit: everything rushes towards the viewer, then the scene fades ---------- */

.leaving {
  pointer-events: none;
  animation: screen-out 0.7s ease-in 0.45s both;
}

.leaving .field {
  transform: translateZ(520px);
  opacity: 0;
}

.leaving .logo3d {
  transform: translateZ(520px) scale(1.2);
  opacity: 0;
}

.leaving .orbit,
.leaving .floor,
.leaving .logo-shadow,
.leaving .pulse-ring {
  opacity: 0;
}

.leaving .content {
  opacity: 0;
  transform: translateY(-8px);
  transition-delay: 0.25s;
}

/* ---------- Keyframes ---------- */

@keyframes fly-out {
  0% {
    transform: translate3d(var(--x), var(--y), -1400px) rotate3d(var(--rx), var(--ry), 0.3, 0deg);
    opacity: 0;
  }
  15% {
    opacity: 0.9;
  }
  80% {
    opacity: 0.9;
  }
  100% {
    transform: translate3d(calc(var(--x) * 2.6), calc(var(--y) * 2.6), 720px)
      rotate3d(var(--rx), var(--ry), 0.3, var(--spin));
    opacity: 0;
  }
}

@keyframes assemble {
  from {
    transform: translateZ(-900px);
    opacity: 0;
  }
  to {
    transform: translateZ(var(--z));
    opacity: 1;
  }
}

@keyframes logo-tilt {
  from {
    transform: rotateY(-26deg) rotateX(10deg) translateY(0);
  }
  to {
    transform: rotateY(26deg) rotateX(-6deg) translateY(-10px);
  }
}

@keyframes shadow-breathe {
  from {
    transform: scale(1);
    opacity: 1;
  }
  to {
    transform: scale(0.85);
    opacity: 0.7;
  }
}

@keyframes pulse-out {
  0% {
    transform: translateZ(-120px) scale(0.7);
    opacity: 0;
  }
  15% {
    opacity: 0.8;
  }
  100% {
    transform: translateZ(380px) scale(1.5);
    opacity: 0;
  }
}

@keyframes orbit {
  from {
    transform: rotateX(72deg) rotateY(10deg) rotateZ(0deg);
  }
  to {
    transform: rotateX(72deg) rotateY(10deg) rotateZ(360deg);
  }
}

@keyframes floor-glide {
  to {
    background-position: 0 64px;
  }
}

@keyframes ecg-trace {
  from {
    stroke-dashoffset: 122;
  }
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes screen-in {
  from {
    opacity: 0;
  }
}

@keyframes screen-out {
  to {
    opacity: 0;
  }
}

/* Calm version without motion: the logo stands still, only the step text changes. */
@media (prefers-reduced-motion: reduce) {
  .particle,
  .floor,
  .orbit,
  .pulse-ring,
  .logo-tilt,
  .logo-shadow,
  .layer,
  .ecg-trace,
  .loading-screen {
    animation: none;
  }

  .field,
  .pulse-ring {
    display: none;
  }

  .leaving {
    animation: screen-out 0.3s ease both;
  }
}
</style>
