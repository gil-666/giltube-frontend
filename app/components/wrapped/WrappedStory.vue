<template>
  <div
    ref="frameRef"
    class="wrapped-frame"
    :class="{ 'w-wide': wide }"
    :style="{ background: hex(current.palette.bg), color: hex(current.palette.fg), '--u': `${u}px` }"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointerleave="onPointerCancel"
    @pointercancel="onPointerCancel"
  >
    <WrappedDecor :key="`decor-${index}`" :pieces="decor" :colors="{ fg: hex(current.palette.fg), accent: hex(current.palette.accent) }" />

    <!-- Header: scrubber-style progress, logo, controls. -->
    <div class="w-top" @pointerdown.stop @pointerup.stop>
      <div class="w-bars">
        <span v-for="(item, barIndex) in slides" :key="barIndex" class="w-bar" :style="{ background: alpha(current.palette.fg, 0.22) }">
          <span class="w-bar-fill" :style="{ background: barColor, width: `${barIndex < index ? 100 : barIndex === index ? progress * 100 : 0}%` }" />
        </span>
      </div>
      <div class="w-head">
        <span class="w-mark">
          <span class="w-logo" :style="logoStyle">G</span>
          <span class="w-mark-text">GILTUBE<span :style="{ color: markAccent }">//</span>WRAPPED <span class="w-mark-year">{{ data.year }}</span></span>
        </span>
        <span class="w-actions">
          <span class="w-counter">{{ current.code }}/{{ String(slides.length).padStart(2, '0') }}</span>
          <button type="button" class="w-icon" :aria-label="paused ? t('wrapped.play') : t('wrapped.pause')" @click="togglePause">
            <svg v-if="paused" viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="currentColor" /></svg>
            <svg v-else viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /></svg>
          </button>
          <button type="button" class="w-icon" :aria-label="t('wrapped.close')" @click="emit('close')">
            <svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" /></svg>
          </button>
        </span>
      </div>
      <p v-if="previewNote" class="w-preview" :style="{ background: hex(current.palette.fg), color: hex(current.palette.bg) }">● {{ previewNote }}</p>
    </div>

    <div :key="`slide-${index}`" class="w-body" :class="{ 'w-body-end': current.kind === 'summary' && !wide }">
      <p class="w-kicker w-in">
        <span class="w-code" :style="accentBlockStyle">{{ current.code }}</span>
        <span>{{ kicker }}</span><span class="w-cursor" :style="{ background: hex(current.palette.accent) }" />
      </p>

      <!-- intro -->
      <template v-if="current.kind === 'intro'">
        <h1 class="w-display w-xl w-in"><span :style="accentStyle">{{ t('wrapped.intro.title', { year: data.year }) }}</span></h1>
        <p class="w-lead w-in">{{ t('wrapped.intro.body', { name: data.user.name }) }}</p>
        <p v-if="data.user.new_this_year" class="w-note w-in">{{ t('wrapped.intro.newMember', { month: monthName(new Date(data.user.joined_at).getMonth() + 1) }) }}</p>
      </template>

      <!-- minutes -->
      <template v-else-if="current.kind === 'minutes'">
        <p class="w-display w-xxl w-in" :style="shadowStyle">{{ num(data.watch.minutes) }}</p>
        <p class="w-unit w-in">{{ t('wrapped.minutes.unit') }}</p>
        <p class="w-chip w-in" :style="chipStyle">RUNTIME {{ wrappedTimecode(data.watch.minutes) }}</p>
        <p class="w-lead w-in">{{ t('wrapped.minutes.body', { hours: num(wrappedHours(data.watch.minutes)), titles: num(data.watch.titles_started) }) }}</p>
        <p v-if="data.watch.titles_finished" class="w-lead w-tight w-in">{{ t('wrapped.minutes.finished', { count: num(data.watch.titles_finished) }) }}</p>
        <p v-if="data.watch.estimated" class="w-note w-in">* {{ t('wrapped.minutes.estimated') }}</p>
      </template>

      <!-- movies / series / channels -->
      <template v-else-if="current.kind === 'movies' || current.kind === 'series' || current.kind === 'channels'">
        <ol class="w-list">
          <li v-for="(item, rank) in listItems" :key="item.id" class="w-row w-in" :style="{ animationDelay: `${150 + rank * 110}ms` }">
            <span class="w-rank" :style="accentStyle">{{ String(rank + 1).padStart(2, '0') }}</span>
            <img
              v-if="item.image_url"
              :src="current.kind === 'channels' ? resolveAvatarUrl(item.image_url) : resolveMediaUrl(item.image_url)"
              alt=""
              class="w-thumb"
              :class="{ 'w-thumb-square': current.kind === 'channels', 'w-thumb-hero': rank === 0 && current.kind !== 'channels' }"
              :style="rank === 0 ? { outline: `calc(var(--u) * 0.6) solid ${hex(current.palette.accent)}` } : undefined"
              loading="eager"
              @error="hideImage"
            >
            <span v-else class="w-thumb w-thumb-empty" :class="{ 'w-thumb-square': current.kind === 'channels' }" :style="{ background: alpha(current.palette.fg, 0.12) }" />
            <span class="w-row-text">
              <span class="w-row-title" :class="{ 'w-row-title-hero': rank === 0 }">{{ item.title }}</span>
              <span class="w-row-sub">{{ rowSubtitle(item) }}</span>
            </span>
          </li>
        </ol>
      </template>

      <!-- genre -->
      <template v-else-if="current.kind === 'genre'">
        <p class="w-display w-xl w-in w-break" :style="accentStyle">{{ data.top_genres[0]?.title }}</p>
        <p class="w-lead w-in">{{ t('wrapped.genre.body', { minutes: num(data.top_genres[0]?.minutes || 0) }) }}</p>
        <p v-if="data.top_genres.length > 1" class="w-note w-in">{{ t('wrapped.genre.also', { genres: data.top_genres.slice(1).map(item => item.title).join(' / ') }) }}</p>
      </template>

      <!-- month -->
      <template v-else-if="current.kind === 'month' && data.active_month">
        <p class="w-display w-xl w-in w-break">{{ monthName(data.active_month.month) }}</p>
        <p class="w-chip w-in" :style="chipStyle">{{ data.year }}-{{ String(data.active_month.month).padStart(2, '0') }}</p>
        <p class="w-lead w-in">{{ t('wrapped.month.body', { count: num(data.active_month.titles) }) }}</p>
      </template>

      <!-- geels -->
      <template v-else-if="current.kind === 'geels'">
        <p class="w-display w-xxl w-in" :style="shadowStyle">{{ num(data.geels.watched) }}</p>
        <p class="w-unit w-in">{{ t('wrapped.geels.unit') }}</p>
        <p v-if="data.geels.rewatches" class="w-chip w-in" :style="chipStyle">↻ {{ t('wrapped.geels.rewatches', data.geels.rewatches) }}</p>
        <div v-if="data.geels.top" class="w-geel w-in">
          <img v-if="data.geels.top.image_url" :src="resolveMediaUrl(data.geels.top.image_url)" alt="" class="w-geel-thumb" :style="{ outline: `calc(var(--u) * 0.6) solid ${hex(current.palette.accent)}` }" @error="hideImage">
          <span class="w-row-text">
            <span class="w-mini" :style="accentStyle">{{ t('wrapped.geels.onRepeat') }}</span>
            <span class="w-row-title">{{ data.geels.top.title }}</span>
            <span class="w-row-sub">{{ t('wrapped.geels.times', { count: data.geels.top.count }) }}</span>
          </span>
        </div>
      </template>

      <!-- music -->
      <template v-else-if="current.kind === 'music' && data.music">
        <p class="w-display w-xxl w-in" :style="shadowStyle">{{ num(data.music.minutes) }}</p>
        <p class="w-unit w-in">{{ t('wrapped.music.unit') }}</p>
        <p v-if="data.music.top_artists[0]" class="w-lead w-in"><span class="w-mini" :style="accentStyle">{{ t('wrapped.music.topArtist') }}</span><br>{{ data.music.top_artists[0].title }}</p>
        <ol class="w-list w-list-tight">
          <li v-for="(item, rank) in data.music.top_tracks.slice(0, 3)" :key="item.id" class="w-row w-in" :style="{ animationDelay: `${250 + rank * 110}ms` }">
            <span class="w-rank" :style="accentStyle">{{ String(rank + 1).padStart(2, '0') }}</span>
            <img v-if="item.image_url" :src="resolveMediaUrl(item.image_url)" alt="" class="w-thumb w-thumb-square" @error="hideImage">
            <span class="w-row-text">
              <span class="w-row-title">{{ item.title }}</span>
              <span class="w-row-sub">{{ item.subtitle }} / {{ t('wrapped.music.plays', item.count) }}</span>
            </span>
          </li>
        </ol>
      </template>

      <!-- community -->
      <template v-else-if="current.kind === 'community'">
        <div class="w-stats">
          <div v-for="(stat, statIndex) in communityStats" :key="stat.key" class="w-stat w-in" :style="{ animationDelay: `${150 + statIndex * 130}ms` }">
            <span class="w-display w-lg" :style="accentStyle">{{ num(stat.value) }}</span>
            <span class="w-unit">{{ t(`wrapped.community.${stat.key}`) }}</span>
          </div>
        </div>
      </template>

      <!-- persona -->
      <template v-else-if="current.kind === 'persona'">
        <p class="w-chip w-in" :style="chipStyle">{{ PERSONA_CODE[data.persona] }}</p>
        <p class="w-display w-xl w-in w-break" :style="shadowStyle">{{ t(`wrapped.personas.${data.persona}.name`) }}</p>
        <p class="w-lead w-in">{{ t(`wrapped.personas.${data.persona}.blurb`) }}</p>
      </template>

      <!-- newcomer -->
      <template v-else-if="current.kind === 'newcomer'">
        <p class="w-display w-xxl w-in" :style="accentStyle">{{ data.year + 1 }}</p>
        <p class="w-lead w-in">{{ t('wrapped.newcomer.body', { next: data.year + 1 }) }}</p>
        <div class="w-buttons w-in" @pointerdown.stop @pointerup.stop>
          <button type="button" class="w-btn" :style="accentBlockStyle" @click="restart">{{ t('wrapped.summary.replay') }}</button>
          <button type="button" class="w-btn w-btn-ghost" :style="ghostStyle" @click="emit('close')">{{ t('wrapped.backHome') }}</button>
        </div>
      </template>

      <!-- summary -->
      <template v-else-if="current.kind === 'summary'">
        <p class="w-name w-in">{{ data.user.name }}</p>
        <dl class="w-summary">
          <div v-for="(row, rowIndex) in summaryRows" :key="row.label" class="w-in" :style="{ animationDelay: `${120 + rowIndex * 90}ms` }">
            <dt>{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </div>
          <div class="w-in" :style="{ animationDelay: `${120 + summaryRows.length * 90}ms` }">
            <dt :style="{ color: hex(current.palette.accent), opacity: 1 }">{{ t('wrapped.summary.type') }} · {{ PERSONA_CODE[data.persona] }}</dt>
            <dd :style="accentStyle">{{ t(`wrapped.personas.${data.persona}.name`) }}</dd>
          </div>
        </dl>
        <div class="w-buttons w-in" @pointerdown.stop @pointerup.stop>
          <button type="button" class="w-btn" :style="accentBlockStyle" :disabled="sharing" @click="shareCard">{{ canShareFiles ? t('wrapped.summary.share') : t('wrapped.summary.download') }}</button>
          <button type="button" class="w-btn w-btn-ghost" :style="ghostStyle" @click="restart">{{ t('wrapped.summary.replay') }}</button>
        </div>
        <p v-if="shareNote" class="w-note">{{ shareNote }}</p>
      </template>
    </div>

    <!-- Desktop arrows. -->
    <template v-if="wide">
      <button
        type="button"
        class="w-arrow w-arrow-prev"
        :style="arrowStyle"
        :disabled="index === 0"
        :aria-label="t('wrapped.previous')"
        @pointerdown.stop
        @pointerup.stop
        @click="previous"
      >
        <svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" /></svg>
      </button>
      <button
        type="button"
        class="w-arrow w-arrow-next"
        :style="arrowStyle"
        :disabled="isLast"
        :aria-label="t('wrapped.next')"
        @pointerdown.stop
        @pointerup.stop
        @click="next"
      >
        <svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" /></svg>
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import WrappedDecor from './WrappedDecor.vue'
import { canvasToBlob, drawWrappedCard } from './wrappedCard'
import type { WrappedData, WrappedMedia } from '~/app/service/wrapped'
import {
  buildWrappedSlides, PERSONA_CODE, WRAPPED_COLORS, WRAPPED_SLIDE_MS, wrappedDecor, wrappedHours, wrappedIsWide,
  wrappedTimecode, wrappedUnit, type WrappedColor,
} from '~/app/utils/wrapped'
import { resolveAvatarUrl, resolveMediaUrl } from '~/app/utils/media'

const props = defineProps<{ data: WrappedData, previewNote?: string }>()
const emit = defineEmits<{ close: [] }>()
const { t, locale } = useI18n()

// Full screen; sizes follow the story unit (see wrappedUnit).
const frameRef = ref<HTMLElement | null>(null)
const size = ref({ width: 390, height: 844 })
const u = computed(() => wrappedUnit(size.value.width, size.value.height))
const wide = computed(() => wrappedIsWide(size.value.width, size.value.height))
let observer: ResizeObserver | undefined

const slides = computed(() => buildWrappedSlides(props.data))
const index = ref(0)
const progress = ref(0)
const paused = ref(false)
const current = computed(() => slides.value[Math.min(index.value, slides.value.length - 1)]!)
const decor = computed(() => wrappedDecor(current.value.shape, size.value.width, size.value.height))

const hex = (color: WrappedColor) => WRAPPED_COLORS[color]
const alpha = (color: WrappedColor, value: number) => {
  const raw = WRAPPED_COLORS[color].slice(1)
  const [r, g, b] = [0, 2, 4].map(offset => parseInt(raw.slice(offset, offset + 2), 16))
  return `rgba(${r}, ${g}, ${b}, ${value})`
}
const onRed = computed(() => current.value.palette.bg === 'red')
const barColor = computed(() => onRed.value ? hex(current.value.palette.fg) : WRAPPED_COLORS.red)
const markAccent = computed(() => onRed.value ? hex(current.value.palette.accent) : WRAPPED_COLORS.red)
const logoStyle = computed(() => onRed.value
  ? { background: WRAPPED_COLORS.paper, color: WRAPPED_COLORS.red }
  : { background: WRAPPED_COLORS.red, color: WRAPPED_COLORS.paper })
const accentStyle = computed(() => ({ color: hex(current.value.palette.accent) }))
// A solid block in the accent color (slide codes, primary buttons).
const accentBlockStyle = computed(() => ({
  background: hex(current.value.palette.accent),
  color: current.value.palette.accent === 'paper' ? WRAPPED_COLORS.red : WRAPPED_COLORS.paper,
}))
const chipStyle = computed(() => ({ borderColor: hex(current.value.palette.fg), color: hex(current.value.palette.fg) }))
// A hard offset shadow on the big numbers, like a misregistered print.
const shadowStyle = computed(() => ({ textShadow: `calc(var(--u) * 0.9) calc(var(--u) * 0.9) 0 ${onRed.value ? WRAPPED_COLORS.void : WRAPPED_COLORS.red}` }))
const ghostStyle = computed(() => ({ borderColor: hex(current.value.palette.fg), color: hex(current.value.palette.fg) }))
const arrowStyle = computed(() => ({ borderColor: alpha(current.value.palette.fg, 0.5), color: hex(current.value.palette.fg) }))

const kicker = computed(() => {
  switch (current.value.kind) {
    case 'intro': return t('wrapped.intro.kicker')
    case 'minutes': return t('wrapped.minutes.kicker')
    case 'movies': return t('wrapped.movies.kicker')
    case 'series': return t('wrapped.series.kicker')
    case 'genre': return t('wrapped.genre.kicker')
    case 'channels': return t('wrapped.channels.kicker')
    case 'month': return t('wrapped.month.kicker')
    case 'geels': return t('wrapped.geels.kicker')
    case 'music': return t('wrapped.music.kicker')
    case 'community': return t('wrapped.community.kicker')
    case 'persona': return t('wrapped.persona.kicker')
    case 'newcomer': return t('wrapped.newcomer.kicker')
    default: return t('wrapped.summary.kicker', { year: props.data.year })
  }
})

const numberFormat = computed(() => new Intl.NumberFormat(locale.value === 'es' ? 'es-MX' : 'en-US'))
const num = (value: number) => numberFormat.value.format(value)
const monthName = (month: number) => new Intl.DateTimeFormat(locale.value === 'es' ? 'es-MX' : 'en-US', { month: 'long' })
  .format(new Date(props.data.year, month - 1, 1))

const listItems = computed<WrappedMedia[]>(() => {
  if (current.value.kind === 'movies') return props.data.top_movies
  if (current.value.kind === 'series') return props.data.top_series
  return props.data.top_channels
})
const rowSubtitle = (item: WrappedMedia) => {
  if (current.value.kind === 'series') return t('wrapped.series.episodes', item.count)
  if (current.value.kind === 'channels') return t('wrapped.channels.videos', item.count)
  const parts = [item.release_year ? String(item.release_year) : '', item.finished ? t('wrapped.movies.finished') : t('wrapped.movies.minutes', { minutes: num(item.minutes) })]
  return parts.filter(Boolean).join(' / ')
}
const hideImage = (event: Event) => { (event.target as HTMLElement).style.visibility = 'hidden' }
const communityStats = computed(() => (['likes', 'comments', 'subscriptions'] as const)
  .map(key => ({ key, value: props.data.community[key] }))
  .filter(stat => stat.value > 0))

const summaryRows = computed(() => {
  const rows = [{ label: t('wrapped.summary.minutes'), value: num(props.data.watch.minutes) }]
  if (props.data.top_movies[0]) rows.push({ label: t('wrapped.summary.topMovie'), value: props.data.top_movies[0].title })
  if (props.data.top_series[0]) rows.push({ label: t('wrapped.summary.topSeries'), value: props.data.top_series[0].title })
  if (props.data.top_genres[0]) rows.push({ label: t('wrapped.summary.topGenre'), value: props.data.top_genres[0].title })
  return rows.slice(0, 4)
})

// Playback: each slide runs WRAPPED_SLIDE_MS; the last one stays.
let frame = 0
let lastTick = 0
const isLast = computed(() => index.value >= slides.value.length - 1)
const tick = (now: number) => {
  if (lastTick && !paused.value && !holding && !isLast.value) {
    progress.value += (now - lastTick) / WRAPPED_SLIDE_MS
    if (progress.value >= 1) next()
  }
  if (isLast.value) progress.value = 1
  lastTick = now
  frame = requestAnimationFrame(tick)
}
const go = (target: number) => {
  index.value = Math.max(0, Math.min(slides.value.length - 1, target))
  progress.value = 0
}
const next = () => go(index.value + 1)
const previous = () => go(index.value - 1)
const restart = () => { paused.value = false; go(0) }
const togglePause = () => { paused.value = !paused.value }

// Tap the left third to go back, anywhere else to go forward; hold to pause.
let holding = false
let holdTimer: ReturnType<typeof setTimeout> | undefined
let wasHold = false
let downX = 0
const onPointerDown = (event: PointerEvent) => {
  if (event.button !== 0) return
  downX = event.clientX
  wasHold = false
  holdTimer = setTimeout(() => { holding = true; wasHold = true }, 220)
}
const onPointerUp = (event: PointerEvent) => {
  clearTimeout(holdTimer)
  holding = false
  if (wasHold || event.button !== 0) return
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  if (downX - box.left < box.width / 3) previous()
  else if (!isLast.value) next()
}
const onPointerCancel = () => { clearTimeout(holdTimer); holding = false }

const onKey = (event: KeyboardEvent) => {
  if (event.key === 'ArrowRight') next()
  else if (event.key === 'ArrowLeft') previous()
  else if (event.key === ' ') { event.preventDefault(); togglePause() }
  else if (event.key === 'Escape') emit('close')
}

// Sharing.
const sharing = ref(false)
const shareNote = ref('')
const canShareFiles = ref(false)
const shareCard = async () => {
  sharing.value = true
  shareNote.value = ''
  try {
    const canvas = await drawWrappedCard({
      year: props.data.year,
      kicker: t('wrapped.summary.kicker', { year: props.data.year }),
      name: props.data.user.name,
      rows: summaryRows.value,
      personaLabel: `${t('wrapped.summary.type')} · ${PERSONA_CODE[props.data.persona]}`,
      persona: t(`wrapped.personas.${props.data.persona}.name`),
      footer: `${window.location.host}/wrapped`,
    })
    const blob = await canvasToBlob(canvas)
    const file = new File([blob], `giltube-wrapped-${props.data.year}.png`, { type: 'image/png' })
    if (canShareFiles.value) {
      try {
        await navigator.share({ files: [file], title: t('wrapped.summary.shareText', { year: props.data.year }) })
        return
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    shareNote.value = t('wrapped.summary.shared')
  } finally {
    sharing.value = false
  }
}

watch(() => props.data, () => go(0))

onMounted(() => {
  const measure = () => {
    if (!frameRef.value) return
    size.value = { width: frameRef.value.clientWidth, height: frameRef.value.clientHeight }
  }
  measure()
  observer = new ResizeObserver(measure)
  if (frameRef.value) observer.observe(frameRef.value)
  frame = requestAnimationFrame(tick)
  window.addEventListener('keydown', onKey)
  try {
    const probe = new File([new Blob()], 'x.png', { type: 'image/png' })
    canShareFiles.value = typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] })
  } catch {
    canShareFiles.value = false
  }
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
  window.removeEventListener('keydown', onKey)
  clearTimeout(holdTimer)
})
</script>

<style scoped>
.wrapped-frame {
  position: fixed; inset: 0; z-index: 60; overflow: hidden;
  font-family: 'WrappedDisplaySemi', 'Rajdhani', system-ui, sans-serif;
  user-select: none; -webkit-user-select: none; touch-action: manipulation;
  transition: background-color 300ms ease, color 300ms ease;
}
.w-top { position: absolute; left: 0; right: 0; top: 0; z-index: 3; padding: calc(var(--u) * 3) calc(var(--u) * 4) 0; }
.w-wide .w-top { padding-left: 4vw; padding-right: 4vw; }
.w-bars { display: flex; gap: calc(var(--u) * 0.6); }
.w-bar { position: relative; flex: 1; height: max(3px, calc(var(--u) * 0.6)); overflow: hidden; }
.w-bar-fill { position: absolute; inset: 0 auto 0 0; }
.w-head { display: flex; align-items: center; justify-content: space-between; margin-top: calc(var(--u) * 3); }
.w-mark { display: inline-flex; align-items: center; gap: calc(var(--u) * 2); }
.w-logo {
  display: inline-grid; place-items: center; width: calc(var(--u) * 7); height: calc(var(--u) * 7);
  font-family: 'WrappedDisplay', sans-serif; font-size: calc(var(--u) * 6); line-height: 1; padding-top: calc(var(--u) * 0.4);
}
.w-mark-text { font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 3.2); letter-spacing: 0.04em; }
.w-mark-year { opacity: 0.6; }
.w-actions { display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.w-counter { font-family: 'WrappedMono', monospace; font-size: calc(var(--u) * 3); opacity: 0.7; margin-right: calc(var(--u) * 1); }
.w-icon { width: calc(var(--u) * 8); height: calc(var(--u) * 8); display: grid; place-items: center; background: transparent; color: inherit; cursor: pointer; }
.w-icon svg { width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.w-preview { display: inline-block; margin-top: calc(var(--u) * 2); padding: calc(var(--u) * 0.8) calc(var(--u) * 2.4); font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 2.6); text-transform: uppercase; }

.w-body { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; justify-content: center; padding: calc(var(--u) * 24) calc(var(--u) * 8) calc(var(--u) * 12); }
.w-body-end { justify-content: flex-end; padding-bottom: calc(var(--u) * 10); }
.w-wide .w-body { padding-left: max(calc(var(--u) * 8), 9vw); padding-right: 0; width: min(54vw, calc(var(--u) * 150)); padding-top: calc(var(--u) * 20); }
.w-kicker {
  display: flex; align-items: center; gap: calc(var(--u) * 2); margin-bottom: calc(var(--u) * 4);
  font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 3.4); text-transform: uppercase; letter-spacing: 0.02em;
}
.w-code { padding: calc(var(--u) * 0.5) calc(var(--u) * 1.4); }
.w-cursor { display: inline-block; width: calc(var(--u) * 1.8); height: calc(var(--u) * 3.6); margin-left: calc(var(--u) * -1); animation: w-blink 1s steps(1) infinite; }
@keyframes w-blink { 50% { opacity: 0; } }
.w-mini { font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 2.8); text-transform: uppercase; margin-bottom: calc(var(--u) * 0.8); display: inline-block; }
.w-display { font-family: 'WrappedDisplay', sans-serif; line-height: 0.86; text-transform: uppercase; letter-spacing: -0.01em; }
.w-xxl { font-size: calc(var(--u) * 30); }
.w-xl { font-size: calc(var(--u) * 19); }
.w-lg { font-size: calc(var(--u) * 16); }
.w-break { overflow-wrap: anywhere; hyphens: auto; }
.w-unit { font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 4.2); text-transform: uppercase; margin-top: calc(var(--u) * 1.5); }
.w-chip {
  align-self: flex-start; margin-top: calc(var(--u) * 3); padding: calc(var(--u) * 0.8) calc(var(--u) * 2);
  border: calc(var(--u) * 0.4) solid; font-family: 'WrappedMono', monospace; font-size: calc(var(--u) * 3.2); letter-spacing: 0.06em;
}
.w-lead { font-size: calc(var(--u) * 6); line-height: 1.12; margin-top: calc(var(--u) * 5); }
.w-tight { margin-top: calc(var(--u) * 1.5); }
.w-note { font-family: 'WrappedMono', monospace; font-size: calc(var(--u) * 2.9); opacity: 0.7; margin-top: calc(var(--u) * 4); line-height: 1.45; }
.w-name { font-family: 'WrappedDisplay', sans-serif; font-size: calc(var(--u) * 9); text-transform: uppercase; line-height: 0.95; margin-bottom: calc(var(--u) * 4); }

.w-list { display: flex; flex-direction: column; gap: calc(var(--u) * 3); }
.w-list-tight { gap: calc(var(--u) * 2.4); margin-top: calc(var(--u) * 5); }
.w-row { display: flex; align-items: center; gap: calc(var(--u) * 3.4); min-width: 0; }
.w-rank { width: calc(var(--u) * 7); flex: none; font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 4.4); }
.w-thumb { width: calc(var(--u) * 13); height: calc(var(--u) * 19.5); flex: none; object-fit: cover; }
.w-thumb-hero { width: calc(var(--u) * 19); height: calc(var(--u) * 28.5); }
.w-thumb-square { width: calc(var(--u) * 14); height: calc(var(--u) * 14); }
.w-row-text { display: flex; flex-direction: column; min-width: 0; }
.w-row-title { font-family: 'WrappedDisplay', sans-serif; font-size: calc(var(--u) * 6); line-height: 0.98; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.w-row-title-hero { font-size: calc(var(--u) * 8); }
.w-row-sub { font-family: 'WrappedMono', monospace; font-size: calc(var(--u) * 2.9); opacity: 0.72; margin-top: calc(var(--u) * 1); text-transform: uppercase; }

.w-geel { display: flex; align-items: center; gap: calc(var(--u) * 4); margin-top: calc(var(--u) * 7); }
.w-geel-thumb { width: calc(var(--u) * 22); height: calc(var(--u) * 39); object-fit: cover; flex: none; }

.w-stats { display: flex; flex-direction: column; gap: calc(var(--u) * 5); }
.w-stat { display: flex; flex-direction: column; }

.w-summary { display: flex; flex-direction: column; gap: calc(var(--u) * 3.2); border-left: calc(var(--u) * 0.8) solid #E5252A; padding-left: calc(var(--u) * 4); }
.w-summary dt { font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 2.8); text-transform: uppercase; opacity: 0.6; }
.w-summary dd { font-family: 'WrappedDisplay', sans-serif; font-size: calc(var(--u) * 8.4); line-height: 1; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.w-buttons { display: flex; flex-wrap: wrap; gap: calc(var(--u) * 3); margin-top: calc(var(--u) * 7); position: relative; z-index: 4; }
.w-btn {
  padding: calc(var(--u) * 2.8) calc(var(--u) * 5); font-family: 'WrappedMonoBold', monospace; font-size: calc(var(--u) * 3.4);
  text-transform: uppercase; cursor: pointer; border: calc(var(--u) * 0.5) solid transparent;
}
.w-btn:disabled { opacity: 0.6; }
.w-btn-ghost { background: transparent; }

.w-arrow {
  position: absolute; top: 50%; z-index: 5; transform: translateY(-50%);
  width: clamp(44px, calc(var(--u) * 11), 72px); height: clamp(44px, calc(var(--u) * 11), 72px);
  display: grid; place-items: center; background: rgba(10, 10, 12, 0.25); border: 2px solid; cursor: pointer;
  transition: background-color 150ms ease, opacity 150ms ease;
}
.w-arrow:hover:not(:disabled) { background: #E5252A; border-color: #E5252A !important; color: #F4F4F6 !important; }
.w-arrow:disabled { opacity: 0.25; cursor: default; }
.w-arrow svg { width: 50%; height: 50%; }
.w-arrow-prev { left: 1.6vw; }
.w-arrow-next { right: 1.6vw; }

.w-in { opacity: 0; animation: w-rise 480ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
.w-body > .w-in:nth-child(2) { animation-delay: 90ms; }
.w-body > .w-in:nth-child(3) { animation-delay: 180ms; }
.w-body > .w-in:nth-child(4) { animation-delay: 270ms; }
.w-body > .w-in:nth-child(5) { animation-delay: 360ms; }
.w-body > .w-in:nth-child(6) { animation-delay: 450ms; }
.w-body > .w-in:nth-child(7) { animation-delay: 540ms; }
@keyframes w-rise {
  0% { opacity: 0; transform: translateX(calc(var(--u) * -3)); clip-path: inset(0 100% 0 0); }
  100% { opacity: 1; transform: none; clip-path: inset(0 0 0 0); }
}
@media (prefers-reduced-motion: reduce) { .w-in { animation: none; opacity: 1; } .w-cursor { animation: none; } }
</style>
