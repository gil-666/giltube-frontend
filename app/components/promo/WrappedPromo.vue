<template>
  <!-- GilTube Wrapped promotion (scene "wrapped"): a custom banner in the
       Wrapped look (void black, GilTube red, Rajdhani + JetBrains Mono),
       made by the Wrapped launch kit. -->
  <section
    ref="root"
    class="wp"
    :class="{ 'is-offscreen': offscreen, 'is-preview': preview }"
    :aria-label="promo.title"
  >
    <div class="wp__grid" aria-hidden="true" />
    <div class="wp__art" aria-hidden="true">
      <span class="wp__tri wp__tri--ghost" />
      <span class="wp__tri" />
      <span v-for="line in lines" :key="line.id" class="wp__line" :style="line.style" />
    </div>

    <div class="wp__body">
      <p class="wp__mark">
        <span class="wp__logo">G</span>
        <span>GILTUBE<b>//</b>WRAPPED <i>{{ year }}</i></span>
      </p>
      <p v-if="promo.badge" class="wp__kicker">
        <span class="wp__code">REC</span>{{ promo.badge }}<span class="wp__cursor" />
      </p>
      <h3 class="wp__title">{{ promo.title }}</h3>
      <p v-if="promo.tagline" class="wp__tagline">{{ promo.tagline }}</p>
      <component
        :is="path ? NuxtLinkComponent : 'a'"
        v-bind="path ? { to: localePath(path) } : { href: promo.url, target: '_blank', rel: 'noopener' }"
        class="wp__btn"
        :tabindex="preview ? -1 : undefined"
        @click="onClick"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></svg>
        {{ promo.cta_label || promo.title }}
      </component>
    </div>
    <p class="wp__timecode" aria-hidden="true">RUNTIME <span>{{ timecode }}</span></p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, resolveComponent } from 'vue'
import { useLocalePath } from '#i18n'
import { recordPromotionEvent, type Promotion } from '~/app/service/promotions'
import '~/app/components/wrapped/wrappedFonts.css'

const props = withDefaults(defineProps<{ promo: Promotion, preview?: boolean }>(), { preview: false })

const localePath = useLocalePath()
const requestURL = useRequestURL()
const NuxtLinkComponent = resolveComponent('NuxtLink')

const root = ref<HTMLElement | null>(null)
const offscreen = ref(false)
const seconds = ref(0)

const year = computed(() => (`${props.promo.label} ${props.promo.title}`.match(/\b(20\d\d)\b/) || [])[1] || '')

// GilTube links open in place; anything else in a new tab.
const path = computed(() => {
  try {
    const target = new URL(props.promo.url)
    return target.host === requestURL.host || target.host === 'giltube.gilservers.com' ? `${target.pathname}${target.search}` : ''
  } catch {
    return ''
  }
})

// A running clock, like a recorder's counter.
const timecode = computed(() => {
  const total = seconds.value
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(total / 3600) % 100)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`
})

// Scan lines beside the play mark, at fixed spots so everyone sees the same picture.
const lines = [
  { top: 34, width: 22, red: true }, { top: 40, width: 32, red: false }, { top: 46, width: 14, red: false },
  { top: 56, width: 28, red: true }, { top: 62, width: 18, red: false },
].map((line, id) => ({
  id,
  style: { top: `${line.top}%`, width: `${line.width}%`, background: line.red ? '#E5252A' : 'rgb(244 244 246 / 0.16)', animationDelay: `${id * -0.7}s` },
}))

let observer: IntersectionObserver | null = null
let counted = false
let timer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  timer = setInterval(() => { if (!offscreen.value) seconds.value++ }, 1000)
  if (typeof IntersectionObserver === 'undefined' || !root.value) return
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      offscreen.value = !entry.isIntersecting
      if (!props.preview && !counted && entry.intersectionRatio >= 0.5) {
        counted = true
        recordPromotionEvent(props.promo.id, 'impression')
      }
    }
  }, { threshold: [0, 0.5] })
  observer.observe(root.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  if (timer) clearInterval(timer)
})

const onClick = (event: MouseEvent) => {
  if (props.preview) {
    event.preventDefault()
    return
  }
  recordPromotionEvent(props.promo.id, 'click')
}
</script>

<style scoped>
.wp {
  --wp-void: #0A0A0C;
  --wp-red: #E5252A;
  --wp-paper: #F4F4F6;
  --promo-height: calc(clamp(8.5rem, 10.5vw, 11rem) * 1.5 + 3rem);
  position: relative;
  height: var(--promo-height);
  overflow: hidden;
  isolation: isolate;
  border-left: 4px solid var(--wp-red);
  border-radius: 0.25rem;
  background: var(--wp-void);
  color: var(--wp-paper);
  container-type: inline-size;
  box-shadow: 0 0 0 1px rgb(255 255 255 / 0.07), 0 18px 40px -24px rgb(229 37 42 / 0.55);
  text-shadow: none;
}

.wp__grid {
  position: absolute;
  inset: 0;
  z-index: -3;
  background-image:
    linear-gradient(rgb(244 244 246 / 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgb(244 244 246 / 0.05) 1px, transparent 1px);
  background-size: 2.5rem 2.5rem;
}

/* The play mark: a red triangle over an outlined ghost, with scan lines. */
.wp__art {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: -2;
  width: 46%;
}

.wp__tri {
  position: absolute;
  top: 50%;
  right: 8%;
  width: min(12rem, 24cqw);
  aspect-ratio: 0.87;
  background: var(--wp-red);
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  transform: translateY(-50%);
}

.wp__tri--ghost {
  right: calc(8% + 1.1rem);
  background: rgb(244 244 246 / 0.12);
  transform: translateY(calc(-50% - 1.1rem));
}

.wp__line {
  position: absolute;
  right: calc(8% + min(12rem, 24cqw) + 1.2rem);
  height: 3px;
  transform-origin: right;
  animation: wp-scan 4.2s ease-in-out infinite alternate;
}

.wp__body {
  position: relative;
  display: flex;
  height: 100%;
  max-width: min(36rem, 62cqw);
  flex-direction: column;
  justify-content: center;
  gap: 0.55rem;
  padding: 1.25rem 1.6rem;
}

.wp__mark {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-family: 'WrappedMonoBold', ui-monospace, monospace;
  font-size: 0.78rem;
  letter-spacing: 0.12em;
}

.wp__mark b { color: var(--wp-red); font-weight: inherit; }
.wp__mark i { font-style: normal; opacity: 0.6; }

.wp__logo {
  display: inline-grid;
  width: 1.7rem;
  height: 1.7rem;
  place-items: center;
  background: var(--wp-red);
  font-family: 'WrappedDisplay', system-ui, sans-serif;
  font-size: 1.35rem;
  letter-spacing: 0;
  line-height: 1;
  padding-top: 0.12rem;
}

.wp__kicker {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0.4rem 0 0;
  font-family: 'WrappedMonoBold', ui-monospace, monospace;
  font-size: 0.8rem;
  text-transform: uppercase;
}

.wp__code {
  padding: 0.1rem 0.4rem;
  background: var(--wp-red);
}

.wp__code::before {
  content: '● ';
  animation: wp-blink 1.2s steps(1) infinite;
}

.wp__cursor {
  width: 0.5rem;
  height: 1rem;
  background: var(--wp-red);
  animation: wp-blink 1s steps(1) infinite;
}

.wp__title {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  font-family: 'WrappedDisplay', system-ui, sans-serif;
  font-size: clamp(2rem, 6.2cqw, 3.6rem);
  font-weight: 400;
  line-height: 0.92;
  text-transform: uppercase;
  text-shadow: 0.18rem 0.18rem 0 var(--wp-red);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.wp__tagline {
  display: -webkit-box;
  max-width: 30rem;
  margin: 0;
  overflow: hidden;
  font-family: 'WrappedMono', ui-monospace, monospace;
  font-size: clamp(0.74rem, 1.3cqw, 0.86rem);
  line-height: 1.45;
  opacity: 0.78;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.wp__btn {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: 0.55rem;
  min-height: 2.6rem;
  margin-top: 0.4rem;
  padding: 0 1.2rem;
  background: var(--wp-red);
  color: var(--wp-paper);
  font-family: 'WrappedMonoBold', ui-monospace, monospace;
  font-size: 0.82rem;
  letter-spacing: 0.06em;
  text-decoration: none;
  text-transform: uppercase;
  box-shadow: 0.3rem 0.3rem 0 var(--wp-paper);
  transition: transform 140ms ease, box-shadow 140ms ease;
}

.wp__btn svg { width: 1rem; height: 1rem; }
.wp__btn:hover { transform: translate(-2px, -2px); box-shadow: 0.45rem 0.45rem 0 var(--wp-paper); }
.wp__btn:active { transform: translate(2px, 2px); box-shadow: 0.1rem 0.1rem 0 var(--wp-paper); }
.wp__btn:focus-visible { outline: 3px solid var(--wp-paper); outline-offset: 4px; }

.wp__timecode {
  position: absolute;
  right: 1.25rem;
  bottom: 0.9rem;
  margin: 0;
  font-family: 'WrappedMono', ui-monospace, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  opacity: 0.55;
}

.wp__timecode span { color: var(--wp-red); opacity: 1; }

.is-offscreen *,
.is-offscreen *::before { animation-play-state: paused; }

@keyframes wp-blink { 50% { opacity: 0; } }
@keyframes wp-scan { from { transform: scaleX(0.55); } to { transform: scaleX(1); } }

/* Narrow banners: the play mark shrinks into the top-right corner. */
@container (max-width: 560px) {
  .wp__body { max-width: none; padding: 1rem 1.1rem; gap: 0.45rem; }
  .wp__art { width: 40%; opacity: 0.85; }
  .wp__tri { top: 30%; width: 26cqw; }
  .wp__line { display: none; }
  .wp__title, .wp__tagline { max-width: 72%; }
  .wp__title { font-size: clamp(1.6rem, 9cqw, 2.2rem); }
  .wp__tagline { font-size: 0.72rem; }
  .wp__timecode { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .wp *, .wp *::before { animation: none !important; }
}
</style>
