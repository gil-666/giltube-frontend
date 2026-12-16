<template>
  <div class="wrapped-stage" :style="{ fontFamily: WRAPPED_FONT.family }">
    <div
      class="wrapped-frame"
      :style="{ background: hex(current.palette.bg), color: hex(current.palette.fg) }"
      @pointerdown="onPointerDown"
      @pointerup="onPointerUp"
      @pointerleave="onPointerCancel"
      @pointercancel="onPointerCancel"
    >
      <WrappedDecor :key="`decor-${index}`" :shape="current.shape" :color="hex(current.kind === 'persona' ? personaColor : current.palette.accent)" />

      <div class="w-top" @pointerdown.stop @pointerup.stop>
        <div class="w-bars">
          <span v-for="(item, barIndex) in slides" :key="barIndex" class="w-bar" :style="{ background: alpha(current.palette.fg, 0.28) }">
            <span class="w-bar-fill" :style="{ background: hex(current.palette.fg), width: `${barIndex < index ? 100 : barIndex === index ? progress * 100 : 0}%` }" />
          </span>
        </div>
        <div class="w-head">
          <span class="w-mark">GilTube <b>{{ t('wrapped.brand') }}</b> {{ data.year }}</span>
          <span class="w-actions">
            <button type="button" class="w-icon" :aria-label="paused ? t('wrapped.play') : t('wrapped.pause')" @click="togglePause">
              <svg v-if="paused" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
              <svg v-else viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
            </button>
            <button type="button" class="w-icon" :aria-label="t('wrapped.close')" @click="emit('close')">
              <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" /></svg>
            </button>
          </span>
        </div>
        <p v-if="previewNote" class="w-preview" :style="{ background: hex(current.palette.fg), color: hex(current.palette.bg) }">{{ previewNote }}</p>
      </div>

      <div :key="`slide-${index}`" class="w-body" :class="{ 'w-body-end': current.kind === 'summary' }">
        <!-- intro -->
        <template v-if="current.kind === 'intro'">
          <p class="w-kicker w-in">{{ t('wrapped.intro.kicker') }}</p>
          <h1 class="w-display w-xl w-in" :style="accentStyle">{{ t('wrapped.intro.title', { year: data.year }) }}</h1>
          <p class="w-lead w-in">{{ t('wrapped.intro.body', { name: data.user.name }) }}</p>
          <p v-if="data.user.new_this_year" class="w-note w-in">{{ t('wrapped.intro.newMember', { month: monthName(new Date(data.user.joined_at).getMonth() + 1) }) }}</p>
        </template>

        <!-- minutes -->
        <template v-else-if="current.kind === 'minutes'">
          <p class="w-kicker w-in">{{ t('wrapped.minutes.kicker') }}</p>
          <p class="w-display w-xxl w-in">{{ num(data.watch.minutes) }}</p>
          <p class="w-unit w-in">{{ t('wrapped.minutes.unit') }}</p>
          <p class="w-lead w-in">{{ t('wrapped.minutes.body', { hours: num(wrappedHours(data.watch.minutes)), titles: num(data.watch.titles_started) }) }}</p>
          <p v-if="data.watch.titles_finished" class="w-lead w-in">{{ t('wrapped.minutes.finished', { count: num(data.watch.titles_finished) }) }}</p>
          <p v-if="data.watch.estimated" class="w-note w-in">{{ t('wrapped.minutes.estimated') }}</p>
        </template>

        <!-- movies / series / channels -->
        <template v-else-if="current.kind === 'movies' || current.kind === 'series' || current.kind === 'channels'">
          <p class="w-kicker w-in">{{ t(`wrapped.${current.kind}.kicker`) }}</p>
          <ol class="w-list">
            <li v-for="(item, rank) in listItems" :key="item.id" class="w-row w-in" :style="{ animationDelay: `${150 + rank * 110}ms` }">
              <span class="w-rank" :style="accentStyle">{{ rank + 1 }}</span>
              <img
                v-if="item.image_url"
                :src="current.kind === 'channels' ? resolveAvatarUrl(item.image_url) : resolveMediaUrl(item.image_url)"
                alt=""
                class="w-thumb"
                :class="{ 'w-thumb-round': current.kind === 'channels', 'w-thumb-hero': rank === 0 && current.kind !== 'channels' }"
                loading="eager"
                @error="hideImage"
              >
              <span v-else class="w-thumb w-thumb-empty" :class="{ 'w-thumb-round': current.kind === 'channels' }" :style="{ background: alpha(current.palette.fg, 0.15) }" />
              <span class="w-row-text">
                <span class="w-row-title" :class="{ 'w-row-title-hero': rank === 0 }">{{ item.title }}</span>
                <span class="w-row-sub">{{ rowSubtitle(item) }}</span>
              </span>
            </li>
          </ol>
        </template>

        <!-- genre -->
        <template v-else-if="current.kind === 'genre'">
          <p class="w-kicker w-in">{{ t('wrapped.genre.kicker') }}</p>
          <p class="w-display w-xl w-in w-break">{{ data.top_genres[0]?.title }}</p>
          <p class="w-lead w-in">{{ t('wrapped.genre.body', { minutes: num(data.top_genres[0]?.minutes || 0) }) }}</p>
          <p v-if="data.top_genres.length > 1" class="w-note w-in">{{ t('wrapped.genre.also', { genres: data.top_genres.slice(1).map(item => item.title).join(' · ') }) }}</p>
        </template>

        <!-- month -->
        <template v-else-if="current.kind === 'month' && data.active_month">
          <p class="w-kicker w-in">{{ t('wrapped.month.kicker') }}</p>
          <p class="w-display w-xl w-in w-break w-cap">{{ monthName(data.active_month.month) }}</p>
          <p class="w-lead w-in">{{ t('wrapped.month.body', { count: num(data.active_month.titles) }) }}</p>
        </template>

        <!-- geels -->
        <template v-else-if="current.kind === 'geels'">
          <p class="w-kicker w-in">{{ t('wrapped.geels.kicker') }}</p>
          <p class="w-display w-xxl w-in">{{ num(data.geels.watched) }}</p>
          <p class="w-unit w-in">{{ t('wrapped.geels.unit') }}</p>
          <p v-if="data.geels.rewatches" class="w-lead w-in">{{ t('wrapped.geels.rewatches', data.geels.rewatches) }}</p>
          <div v-if="data.geels.top" class="w-geel w-in">
            <img v-if="data.geels.top.image_url" :src="resolveMediaUrl(data.geels.top.image_url)" alt="" class="w-geel-thumb" @error="hideImage">
            <span class="w-row-text">
              <span class="w-kicker w-small">{{ t('wrapped.geels.onRepeat') }}</span>
              <span class="w-row-title">{{ data.geels.top.title }}</span>
              <span class="w-row-sub">{{ t('wrapped.geels.times', { count: data.geels.top.count }) }}</span>
            </span>
          </div>
        </template>

        <!-- music -->
        <template v-else-if="current.kind === 'music' && data.music">
          <p class="w-kicker w-in">{{ t('wrapped.music.kicker') }}</p>
          <p class="w-display w-xxl w-in">{{ num(data.music.minutes) }}</p>
          <p class="w-unit w-in">{{ t('wrapped.music.unit') }}</p>
          <p v-if="data.music.top_artists[0]" class="w-lead w-in"><b>{{ t('wrapped.music.topArtist') }}:</b> {{ data.music.top_artists[0].title }}</p>
          <ol class="w-list w-list-tight">
            <li v-for="(item, rank) in data.music.top_tracks.slice(0, 3)" :key="item.id" class="w-row w-in" :style="{ animationDelay: `${250 + rank * 110}ms` }">
              <span class="w-rank" :style="accentStyle">{{ rank + 1 }}</span>
              <img v-if="item.image_url" :src="resolveMediaUrl(item.image_url)" alt="" class="w-thumb w-thumb-square" @error="hideImage">
              <span class="w-row-text">
                <span class="w-row-title">{{ item.title }}</span>
                <span class="w-row-sub">{{ item.subtitle }} · {{ t('wrapped.music.plays', item.count) }}</span>
              </span>
            </li>
          </ol>
        </template>

        <!-- community -->
        <template v-else-if="current.kind === 'community'">
          <p class="w-kicker w-in">{{ t('wrapped.community.kicker') }}</p>
          <div class="w-stats">
            <div v-for="(stat, statIndex) in communityStats" :key="stat.key" class="w-stat w-in" :style="{ animationDelay: `${150 + statIndex * 130}ms` }">
              <span class="w-display w-lg" :style="accentStyle">{{ num(stat.value) }}</span>
              <span class="w-unit">{{ t(`wrapped.community.${stat.key}`) }}</span>
            </div>
          </div>
        </template>

        <!-- persona -->
        <template v-else-if="current.kind === 'persona'">
          <p class="w-kicker w-in">{{ t('wrapped.persona.kicker') }}</p>
          <p class="w-display w-xl w-in w-break" :style="{ color: hex(personaColor) }">{{ t(`wrapped.personas.${data.persona}.name`) }}</p>
          <p class="w-lead w-in">{{ t(`wrapped.personas.${data.persona}.blurb`) }}</p>
        </template>

        <!-- newcomer -->
        <template v-else-if="current.kind === 'newcomer'">
          <p class="w-kicker w-in">{{ t('wrapped.newcomer.kicker') }}</p>
          <p class="w-display w-xl w-in">{{ data.year + 1 }}</p>
          <p class="w-lead w-in">{{ t('wrapped.newcomer.body', { next: data.year + 1 }) }}</p>
          <div class="w-buttons w-in" @pointerdown.stop @pointerup.stop>
            <button type="button" class="w-btn" :style="buttonStyle" @click="restart">{{ t('wrapped.summary.replay') }}</button>
            <button type="button" class="w-btn w-btn-ghost" :style="ghostStyle" @click="emit('close')">{{ t('wrapped.backHome') }}</button>
          </div>
        </template>

        <!-- summary -->
        <template v-else-if="current.kind === 'summary'">
          <p class="w-kicker w-in" :style="accentStyle">{{ t('wrapped.summary.kicker', { year: data.year }) }}</p>
          <p class="w-name w-in">{{ data.user.name }}</p>
          <dl class="w-summary">
            <div v-for="(row, rowIndex) in summaryRows" :key="row.label" class="w-in" :style="{ animationDelay: `${120 + rowIndex * 90}ms` }">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </div>
            <div class="w-in" :style="{ animationDelay: `${120 + summaryRows.length * 90}ms` }">
              <dt :style="{ color: hex(personaColor), opacity: 1 }">{{ t('wrapped.summary.type') }}</dt>
              <dd :style="{ color: hex(personaColor) }">{{ t(`wrapped.personas.${data.persona}.name`) }}</dd>
            </div>
          </dl>
          <div class="w-buttons w-in" @pointerdown.stop @pointerup.stop>
            <button type="button" class="w-btn" :style="buttonStyle" :disabled="sharing" @click="shareCard">{{ canShareFiles ? t('wrapped.summary.share') : t('wrapped.summary.download') }}</button>
            <button type="button" class="w-btn w-btn-ghost" :style="ghostStyle" @click="restart">{{ t('wrapped.summary.replay') }}</button>
          </div>
          <p v-if="shareNote" class="w-note">{{ shareNote }}</p>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import WrappedDecor from './WrappedDecor.vue'
import { canvasToBlob, drawWrappedCard } from './wrappedCard'
import type { WrappedData, WrappedMedia } from '~/app/service/wrapped'
import { buildWrappedSlides, PERSONA_ACCENT, WRAPPED_COLORS, WRAPPED_FONT, WRAPPED_SLIDE_MS, wrappedHours, type WrappedColor } from '~/app/utils/wrapped'
import { resolveAvatarUrl, resolveMediaUrl } from '~/app/utils/media'

const props = defineProps<{ data: WrappedData, previewNote?: string }>()
const emit = defineEmits<{ close: [] }>()
const { t, locale } = useI18n()

const slides = computed(() => buildWrappedSlides(props.data))
const index = ref(0)
const progress = ref(0)
const paused = ref(false)
const current = computed(() => slides.value[Math.min(index.value, slides.value.length - 1)]!)
const personaColor = computed<WrappedColor>(() => PERSONA_ACCENT[props.data.persona] || 'lemon')

const hex = (color: WrappedColor) => WRAPPED_COLORS[color]
const alpha = (color: WrappedColor, value: number) => {
  const raw = WRAPPED_COLORS[color].slice(1)
  const [r, g, b] = [0, 2, 4].map(offset => parseInt(raw.slice(offset, offset + 2), 16))
  return `rgba(${r}, ${g}, ${b}, ${value})`
}
const accentStyle = computed(() => ({ color: hex(current.value.palette.accent) }))
const buttonStyle = computed(() => ({ background: hex(current.value.palette.fg), color: hex(current.value.palette.bg) }))
const ghostStyle = computed(() => ({ borderColor: hex(current.value.palette.fg), color: hex(current.value.palette.fg) }))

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
  return parts.filter(Boolean).join(' · ')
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
    const canvas = drawWrappedCard({
      kicker: t('wrapped.summary.kicker', { year: props.data.year }),
      name: props.data.user.name,
      rows: summaryRows.value,
      personaLabel: t('wrapped.summary.type'),
      persona: t(`wrapped.personas.${props.data.persona}.name`),
      personaColor: hex(personaColor.value),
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
  cancelAnimationFrame(frame)
  window.removeEventListener('keydown', onKey)
  clearTimeout(holdTimer)
})
</script>

<style scoped>
.wrapped-stage {
  position: fixed; inset: 0; z-index: 60;
  display: flex; align-items: center; justify-content: center;
  background: #0B0620;
}
.wrapped-frame {
  position: relative; overflow: hidden;
  width: min(100vw, calc(100dvh * 9 / 16));
  height: min(100dvh, calc(100vw * 16 / 9));
  container-type: size;
  user-select: none; -webkit-user-select: none; touch-action: manipulation;
  transition: background-color 350ms ease, color 350ms ease;
}
@media (max-width: 639px) {
  .wrapped-frame { width: 100vw; height: 100dvh; }
}
@media (min-width: 640px) {
  .wrapped-frame { height: min(94dvh, calc(100vw * 16 / 9)); width: min(100vw, calc(94dvh * 9 / 16)); border-radius: 22px; box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55); }
}
.w-top { position: absolute; left: 0; right: 0; top: 0; z-index: 3; padding: 3cqw 4cqw 0; }
.w-bars { display: flex; gap: 1cqw; }
.w-bar { position: relative; flex: 1; height: max(3px, 0.7cqw); border-radius: 99px; overflow: hidden; }
.w-bar-fill { position: absolute; inset: 0 auto 0 0; border-radius: 99px; }
.w-head { display: flex; align-items: center; justify-content: space-between; margin-top: 3cqw; }
.w-mark { font-size: 4.2cqw; font-weight: 600; letter-spacing: -0.01em; }
.w-mark b { font-weight: 900; }
.w-actions { display: flex; gap: 1.5cqw; }
.w-icon { width: 9cqw; height: 9cqw; display: grid; place-items: center; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
.w-icon svg { width: 5.6cqw; height: 5.6cqw; }
.w-preview { display: inline-block; margin-top: 2cqw; padding: 0.8cqw 2.4cqw; border-radius: 99px; font-size: 3cqw; font-weight: 800; }

.w-body { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; justify-content: center; padding: 24cqw 8cqw 12cqw; }
.w-body-end { justify-content: flex-end; padding-bottom: 10cqw; }
.w-kicker { font-size: 4.4cqw; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 3cqw; }
.w-small { font-size: 3cqw; margin-bottom: 0.6cqw; }
.w-display { font-weight: 900; line-height: 0.92; letter-spacing: -0.035em; }
.w-xxl { font-size: 27cqw; }
.w-xl { font-size: 17cqw; }
.w-lg { font-size: 14cqw; }
.w-break { overflow-wrap: anywhere; hyphens: auto; }
.w-cap::first-letter { text-transform: uppercase; }
.w-unit { font-size: 6cqw; font-weight: 800; margin-top: 1cqw; }
.w-lead { font-size: 5.2cqw; font-weight: 600; line-height: 1.25; margin-top: 5cqw; }
.w-lead + .w-lead { margin-top: 2cqw; }
.w-note { font-size: 3.4cqw; font-weight: 500; opacity: 0.75; margin-top: 4cqw; line-height: 1.35; }
.w-name { font-size: 7cqw; font-weight: 800; margin-bottom: 4cqw; }

.w-list { display: flex; flex-direction: column; gap: 3.2cqw; margin-top: 2cqw; }
.w-list-tight { gap: 2.4cqw; margin-top: 5cqw; }
.w-row { display: flex; align-items: center; gap: 3.4cqw; min-width: 0; }
.w-rank { width: 6cqw; flex: none; font-size: 7cqw; font-weight: 900; text-align: center; }
.w-thumb { width: 13cqw; height: 19.5cqw; flex: none; object-fit: cover; border-radius: 1.6cqw; }
.w-thumb-hero { width: 19cqw; height: 28.5cqw; }
.w-thumb-round { width: 15cqw; height: 15cqw; border-radius: 50%; }
.w-thumb-square { width: 13cqw; height: 13cqw; }
.w-row-text { display: flex; flex-direction: column; min-width: 0; }
.w-row-title { font-size: 5cqw; font-weight: 800; line-height: 1.1; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.w-row-title-hero { font-size: 6.4cqw; }
.w-row-sub { font-size: 3.6cqw; font-weight: 600; opacity: 0.75; margin-top: 0.8cqw; }

.w-geel { display: flex; align-items: center; gap: 4cqw; margin-top: 7cqw; }
.w-geel-thumb { width: 22cqw; height: 39cqw; object-fit: cover; border-radius: 2.4cqw; flex: none; }

.w-stats { display: flex; flex-direction: column; gap: 5cqw; margin-top: 2cqw; }
.w-stat { display: flex; flex-direction: column; }

.w-summary { display: flex; flex-direction: column; gap: 3.6cqw; }
.w-summary dt { font-size: 3.4cqw; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.7; }
.w-summary dd { font-size: 7.4cqw; font-weight: 900; line-height: 1.05; letter-spacing: -0.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.w-buttons { display: flex; flex-wrap: wrap; gap: 3cqw; margin-top: 7cqw; position: relative; z-index: 4; }
.w-btn { padding: 3.2cqw 6cqw; border-radius: 99px; font-size: 4.2cqw; font-weight: 800; cursor: pointer; border: 0.6cqw solid transparent; }
.w-btn:disabled { opacity: 0.6; }
.w-btn-ghost { background: transparent; }

.w-in { opacity: 0; animation: w-rise 520ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
.w-body > .w-in:nth-child(2) { animation-delay: 90ms; }
.w-body > .w-in:nth-child(3) { animation-delay: 180ms; }
.w-body > .w-in:nth-child(4) { animation-delay: 270ms; }
.w-body > .w-in:nth-child(5) { animation-delay: 360ms; }
.w-body > .w-in:nth-child(6) { animation-delay: 450ms; }
@keyframes w-rise { from { opacity: 0; transform: translateY(5cqw); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .w-in { animation: none; opacity: 1; } }
</style>
