<template>
  <div class="dl-page">
    <!-- Hero -->
    <section class="dl-hero">
      <div class="dl-hero__glow" aria-hidden="true" />
      <div class="dl-hero__text">
        <h1 class="dl-title">{{ t('getApp.title') }}</h1>
        <p class="dl-lead">{{ t('getApp.lead') }}</p>
        <div class="dl-hero__ctas">
          <a href="#windows" class="dl-btn dl-btn--light" @click.prevent="scrollTo('windows')">
            <WindowsIcon class="h-4 w-4" />
            {{ t('getApp.windows') }}
          </a>
          <a href="#android" class="dl-btn" @click.prevent="scrollTo('android')">
            <AndroidIcon class="h-4 w-4" />
            {{ t('getApp.android') }}
          </a>
        </div>
      </div>

      <!-- Devices -->
      <div class="dl-devices" aria-hidden="true">
        <div class="dl-window">
          <div class="dl-window__bar">
            <img src="/icon-192.png" alt="" class="h-3.5 w-3.5 rounded-[4px]">
            <span class="dl-window__nav">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="opacity-40"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            </span>
            <span class="dl-window__title">GilTube</span>
            <span class="dl-window__controls"><i /><i /><i /></span>
          </div>
          <img src="/giltube-desktop.png" alt="" class="dl-window__shot" loading="eager">
        </div>
        <div class="dl-phone">
          <div class="dl-phone__notch" />
          <img src="/giltube-mobile.png" alt="" class="dl-phone__shot">
        </div>
      </div>
    </section>

    <!-- Platforms -->
    <section class="dl-grid">
      <!-- Windows -->
      <article id="windows" class="dl-card">
        <div class="dl-card__head">
          <span class="dl-card__icon dl-card__icon--windows"><WindowsIcon class="h-6 w-6" /></span>
          <div>
            <h2 class="dl-card__title">{{ t('getApp.windowsTitle') }}</h2>
            <p class="dl-card__meta">
              <template v-if="desktop">{{ t('getApp.version', { version: desktop.version }) }}<template v-if="desktop.size"> · {{ formatSize(desktop.size) }}</template> · Windows 10/11</template>
              <template v-else>Windows 10/11 · 64-bit</template>
            </p>
          </div>
        </div>

        <ul class="dl-features">
          <li v-for="feature in windowsFeatures" :key="feature.key">
            <span class="dl-features__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="feature.icon" /></svg></span>
            <span>
              <strong>{{ t(`getApp.windowsFeatures.${feature.key}.title`) }}</strong>
              <span>{{ t(`getApp.windowsFeatures.${feature.key}.text`) }}</span>
            </span>
          </li>
        </ul>

        <div class="dl-card__foot">
          <div v-if="inDesktopApp" class="dl-note dl-note--ok">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0"><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></svg>
            {{ t('getApp.usingDesktop') }}
          </div>
          <template v-else>
            <a
              :href="desktop?.url || '#'"
              class="dl-btn dl-btn--primary dl-btn--lg"
              :class="{ 'pointer-events-none opacity-50': !desktop }"
              :aria-disabled="!desktop"
              download
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
              {{ t('getApp.downloadWindows') }}
            </a>
            <p class="dl-fineprint">{{ t('getApp.smartScreen') }}</p>
          </template>
        </div>
      </article>

      <!-- Android -->
      <article id="android" class="dl-card" :class="{ 'dl-card--first': isAndroid }">
        <div class="dl-card__head">
          <span class="dl-card__icon dl-card__icon--android"><AndroidIcon class="h-6 w-6" /></span>
          <div class="min-w-0 flex-1">
            <h2 class="dl-card__title">{{ t('getApp.androidTitle') }}</h2>
            <p class="dl-card__meta">{{ t('getApp.androidMeta') }}</p>
          </div>
        </div>

        <ul class="dl-features">
          <li v-for="feature in androidFeatures" :key="feature.key">
            <span class="dl-features__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="feature.icon" /></svg></span>
            <span>
              <strong>{{ t(`getApp.androidFeatures.${feature.key}.title`) }}</strong>
              <span>{{ t(`getApp.androidFeatures.${feature.key}.text`) }}</span>
            </span>
          </li>
        </ul>

        <div class="dl-card__foot">
          <a :href="PLAY_STORE_URL" target="_blank" rel="noopener" class="dl-play">
            <svg viewBox="0 0 24 24" class="h-7 w-7" aria-hidden="true">
              <path fill="#00d7fe" d="M3.6 2.3 13.4 12l-9.8 9.7c-.4-.2-.6-.7-.6-1.2V3.5c0-.5.2-1 .6-1.2z" />
              <path fill="#ffce00" d="m16.8 8.6-3.4 3.4 3.4 3.4 3.8-2.2c.9-.5.9-1.9 0-2.4z" />
              <path fill="#ff3a44" d="M13.4 12 3.6 21.7c.4.2.9.2 1.4-.1l11.8-6.2z" />
              <path fill="#00f076" d="M13.4 12 16.8 8.6 5 2.4c-.5-.3-1-.3-1.4-.1z" />
            </svg>
            <span class="flex flex-col leading-tight">
              <span class="text-[11px] font-medium uppercase tracking-wider opacity-70">{{ t('getApp.getItOn') }}</span>
              <span class="text-lg font-semibold">Google Play</span>
            </span>
          </a>
          <p class="dl-fineprint">{{ t('getApp.playFineprint') }}</p>
        </div>
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref } from 'vue'
import { getDesktopRelease, PLAY_STORE_URL, type DesktopRelease } from '~/app/service/apps'
import { useDesktopApp } from '~/app/composables/useDesktopApp'

const { t } = useI18n()
useHead({ title: () => `${t('getApp.metaTitle')} - GilTube` })

const WindowsIcon = defineComponent({
  setup: () => () => h('svg', { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' }, [
    h('path', { d: 'M3 5.1 10.4 4v7.1H3zM11.4 3.9 21 2.5v8.6h-9.6zM3 12.1h7.4v7.1L3 18.1zM11.4 12.1H21v8.6l-9.6-1.4z' }),
  ]),
})
const AndroidIcon = defineComponent({
  setup: () => () => h('svg', { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' }, [
    h('path', { d: 'M17.6 9.48l1.84-3.18a.38.38 0 0 0-.66-.38l-1.86 3.22a11.5 11.5 0 0 0-9.84 0L5.22 5.92a.38.38 0 0 0-.66.38L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25A1.25 1.25 0 1 1 8.25 14 1.25 1.25 0 0 1 7 15.25zm10 0A1.25 1.25 0 1 1 18.25 14 1.25 1.25 0 0 1 17 15.25z' }),
  ]),
})

const windowsFeatures = [
  { key: 'offline', icon: 'M12 3.75v11.25m0 0 4.5-4.5M12 15l-4.5-4.5M4.5 19.5h15' },
  { key: 'updates', icon: 'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6' },
  { key: 'native', icon: 'M3 5h18v12H3zM8 21h8M12 17v4' },
  { key: 'theme', icon: 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.8.7-1.4 1.5-1.4H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8zM7.5 12.5h.01M9.5 8.5h.01M14.5 8.5h.01' },
]
const androidFeatures = [
  { key: 'gilflix', icon: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4' },
  { key: 'live', icon: 'M12 12h.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8' },
  { key: 'geels', icon: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 9.5v5l4-2.5z' },
  { key: 'tv', icon: 'M3 6h18v11H3zM8 21h8M12 17v4' },
]

// Windows
const desktop = ref<DesktopRelease | null>(null)
const { hasDesktopDownloads } = useDesktopApp()
const inDesktopApp = computed(() => hasDesktopDownloads.value)

// On an Android phone, the Android card comes first.
const isAndroid = ref(false)

const formatSize = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

onMounted(() => {
  isAndroid.value = /Android/i.test(navigator.userAgent)
  void getDesktopRelease().then((release) => { desktop.value = release })
  if (location.hash === '#android' || location.hash === '#windows') setTimeout(() => scrollTo(location.hash.slice(1)), 150)
})
</script>

<style scoped>
.dl-page {
  min-height: 100vh;
  overflow-x: hidden;
  padding: 0 1rem 5rem;
  color: rgb(var(--gt-zinc-100));
}

@media (min-width: 768px) {
  .dl-page { padding: 0 2rem 6rem; }
}

/* Hero */
.dl-hero {
  position: relative;
  display: grid;
  max-width: 76rem;
  margin: 0 auto;
  padding: 3rem 0 2rem;
  gap: 3rem;
  align-items: center;
}

@media (min-width: 1100px) {
  .dl-hero { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); padding: 4.5rem 0 3rem; }
}

.dl-hero__glow {
  position: absolute;
  inset: -6rem -20% auto;
  height: 32rem;
  z-index: -1;
  background:
    radial-gradient(40% 50% at 70% 40%, rgb(var(--gt-primary) / 0.22), transparent 70%),
    radial-gradient(30% 40% at 20% 20%, rgb(var(--gt-accent) / 0.12), transparent 70%);
  filter: blur(10px);
  pointer-events: none;
}

.dl-title {
  margin: 1rem 0 0;
  font-size: clamp(2.4rem, 5vw, 4rem);
  font-weight: 800;
  line-height: 1.02;
  letter-spacing: -0.04em;
  background: linear-gradient(180deg, rgb(var(--gt-white)), rgb(var(--gt-zinc-300)));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.dl-lead {
  max-width: 32rem;
  margin: 1.25rem 0 0;
  color: rgb(var(--gt-zinc-400));
  font-size: 1.125rem;
  line-height: 1.6;
}

.dl-hero__ctas { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 2rem; }

/* Devices */
.dl-devices { position: relative; padding: 0 2.5rem 2rem 0; animation: dl-rise 700ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }

.dl-window {
  overflow: hidden;
  border: 1px solid rgb(var(--gt-white) / 0.1);
  border-radius: 0.875rem;
  background: rgb(var(--gt-zinc-950));
  box-shadow: 0 40px 100px -30px rgb(0 0 0 / 0.8), 0 0 0 1px rgb(0 0 0 / 0.4);
  transform: perspective(1800px) rotateY(-6deg) rotateX(2deg);
  transform-origin: left center;
}

.dl-window__bar {
  display: flex;
  height: 1.75rem;
  align-items: center;
  gap: 0.6rem;
  padding: 0 0.6rem;
  border-bottom: 1px solid rgb(var(--gt-white) / 0.05);
  color: rgb(var(--gt-zinc-400));
}

.dl-window__nav { display: flex; gap: 0.35rem; }
.dl-window__nav svg { height: 0.7rem; width: 0.7rem; }
.dl-window__title { flex: 1; text-align: center; font-size: 0.6rem; font-weight: 500; }
.dl-window__controls { display: flex; gap: 0.9rem; padding-right: 0.25rem; }
.dl-window__controls i { display: block; width: 0.5rem; height: 1px; background: currentColor; }
.dl-window__controls i:nth-child(2) { height: 0.45rem; border: 1px solid currentColor; background: none; }
.dl-window__controls i:nth-child(3) { height: 0.5rem; background: linear-gradient(45deg, transparent 45%, currentColor 45% 55%, transparent 55%), linear-gradient(-45deg, transparent 45%, currentColor 45% 55%, transparent 55%); }
.dl-window__shot { display: block; width: 100%; aspect-ratio: 2049 / 1101; object-fit: cover; }

.dl-phone {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 26%;
  min-width: 7rem;
  overflow: hidden;
  border: 0.35rem solid rgb(var(--gt-zinc-800));
  border-radius: 1.6rem;
  background: rgb(var(--gt-zinc-950));
  box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.9), 0 0 0 1px rgb(var(--gt-white) / 0.08);
  animation: dl-float 6s ease-in-out infinite;
}

.dl-phone__notch {
  position: absolute;
  top: 0.4rem;
  left: 50%;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: #000;
  transform: translateX(-50%);
}

.dl-phone__shot { display: block; width: 100%; aspect-ratio: 760 / 1500; object-fit: cover; object-position: top; }

@keyframes dl-float { 50% { transform: translateY(-8px); } }
@keyframes dl-rise { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }

/* Buttons */
.dl-btn {
  display: inline-flex;
  height: 2.75rem;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: 999px;
  background: rgb(var(--gt-white) / 0.08);
  padding: 0 1.25rem;
  color: rgb(var(--gt-zinc-100));
  font-size: 0.9375rem;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 150ms ease, transform 150ms ease, box-shadow 200ms ease;
}

.dl-btn:hover { background: rgb(var(--gt-white) / 0.14); }
.dl-btn:active { transform: scale(0.97); }
.dl-btn:disabled { cursor: not-allowed; opacity: 0.5; }
.dl-btn--light { background: rgb(var(--gt-zinc-100)); color: rgb(var(--gt-zinc-950)); }
.dl-btn--light:hover { background: rgb(var(--gt-white)); }
.dl-btn--primary { background: rgb(var(--gt-primary-600)); color: rgb(var(--gt-on-primary)); box-shadow: 0 10px 30px -10px rgb(var(--gt-primary) / 0.6); }
.dl-btn--primary:hover:not(:disabled) { background: rgb(var(--gt-primary-500)); box-shadow: 0 14px 34px -10px rgb(var(--gt-primary) / 0.75); }
.dl-btn--lg { height: 3.25rem; width: 100%; font-size: 1rem; }

/* Cards */
.dl-grid {
  display: grid;
  max-width: 76rem;
  margin: 1rem auto 0;
  gap: 1.25rem;
}

@media (min-width: 900px) {
  .dl-grid { grid-template-columns: 1fr 1fr; }
}

.dl-card {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  scroll-margin-top: 6rem;
  border: 1px solid rgb(var(--gt-white) / 0.07);
  border-radius: 1.5rem;
  background: linear-gradient(180deg, rgb(var(--gt-zinc-900) / 0.9), rgb(var(--gt-zinc-900) / 0.5));
  padding: 1.75rem;
  animation: dl-rise 600ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.dl-card + .dl-card { animation-delay: 80ms; }
.dl-card--first { order: -1; }

.dl-card__head { display: flex; align-items: center; gap: 1rem; }

.dl-card__icon {
  display: grid;
  width: 3rem;
  height: 3rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.875rem;
}

.dl-card__icon--windows { background: linear-gradient(135deg, rgb(56 189 248 / 0.25), rgb(37 99 235 / 0.25)); color: #7dd3fc; }
.dl-card__icon--android { background: linear-gradient(135deg, rgb(74 222 128 / 0.22), rgb(22 163 74 / 0.22)); color: #86efac; }

.dl-card__title { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin: 0; font-size: 1.375rem; font-weight: 700; letter-spacing: -0.02em; }
.dl-card__meta { margin: 0.125rem 0 0; color: rgb(var(--gt-zinc-400)); font-size: 0.875rem; }
.dl-card__foot { margin-top: auto; display: flex; flex-direction: column; gap: 0.75rem; }

.dl-features { display: grid; gap: 1rem; margin: 0; padding: 0; list-style: none; }

@media (min-width: 640px) {
  .dl-features { grid-template-columns: 1fr 1fr; }
}

.dl-features li { display: flex; gap: 0.75rem; font-size: 0.875rem; }
.dl-features li > span:last-child { display: flex; flex-direction: column; color: rgb(var(--gt-zinc-400)); line-height: 1.45; }
.dl-features strong { color: rgb(var(--gt-zinc-100)); font-weight: 600; }
.dl-features__icon { display: grid; width: 2rem; height: 2rem; flex-shrink: 0; place-items: center; border-radius: 0.625rem; background: rgb(var(--gt-white) / 0.05); color: rgb(var(--gt-zinc-200)); }
.dl-features__icon svg { width: 1.1rem; height: 1.1rem; }

.dl-fineprint { margin: 0; color: rgb(var(--gt-zinc-500)); font-size: 0.75rem; line-height: 1.5; }

.dl-note { display: flex; align-items: center; gap: 0.5rem; border-radius: 0.875rem; background: rgb(var(--gt-white) / 0.05); padding: 0.875rem 1rem; color: rgb(var(--gt-zinc-200)); font-size: 0.875rem; }
.dl-note--ok { background: rgb(74 222 128 / 0.08); color: #bbf7d0; }

.dl-play {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: 0.75rem;
  border: 1px solid rgb(var(--gt-white) / 0.2);
  border-radius: 0.875rem;
  background: #000;
  padding: 0.6rem 1.4rem 0.6rem 1rem;
  color: #fff;
  transition: transform 150ms ease, border-color 150ms ease, box-shadow 200ms ease;
}
.dl-play:hover { border-color: rgb(var(--gt-white) / 0.4); box-shadow: 0 12px 30px -12px rgb(0 0 0 / 0.9); transform: translateY(-1px); }

@media (prefers-reduced-motion: reduce) {
  .dl-phone, .dl-devices, .dl-card { animation: none; }
}
</style>
