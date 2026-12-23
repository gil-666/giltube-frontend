<template>
  <div class="min-h-screen bg-zinc-950 px-4 py-8 text-white md:px-8">
    <div class="mx-auto max-w-3xl">
      <NuxtLink :to="localePath('/warnings')" class="text-sm text-zinc-400 transition hover:text-white">← {{ t('moderation.back') }}</NuxtLink>

      <div v-if="loading" class="py-12 text-center text-zinc-400">{{ t('moderation.loading') }}</div>
      <p v-else-if="error" class="mt-6 rounded-lg border border-red-500/30 bg-red-950/40 p-3 text-sm text-red-200" role="alert">{{ error }}</p>

      <article v-else-if="item" class="mt-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full border px-2.5 py-0.5 text-xs font-semibold" :class="moderationStateClass(item.state, item.kind)">
            {{ item.kind === 'music_notice' ? t('moderation.kind.music_notice') : t(`moderation.state.${item.state}`) }}
          </span>
          <span class="text-xs text-zinc-500">{{ item.channel_name }}</span>
        </div>
        <h1 class="mt-2 text-2xl font-semibold tracking-tight">{{ t(`moderation.kind.${item.kind}`) }}</h1>

        <!-- What it means -->
        <p class="mt-3 rounded-xl border p-4 text-sm leading-6" :class="explanationClass">{{ explanation }}</p>

        <!-- Strike meter -->
        <div v-if="item.kind === 'warning' && response" class="mt-4 rounded-xl border border-white/[0.07] bg-zinc-900 p-4">
          <div class="flex gap-1.5">
            <span v-for="n in response.strikes_to_ban" :key="n" class="h-2 flex-1 rounded-full" :class="n <= response.active_strikes ? 'bg-red-500' : 'bg-white/10'" />
          </div>
          <p class="mt-2 text-xs text-zinc-400">
            {{ t('moderation.strikes', { count: response.active_strikes, max: response.strikes_to_ban }) }} ·
            {{ t('moderation.strikesExplainer', { days: response.strike_days, max: response.strikes_to_ban }) }}
          </p>
        </div>

        <!-- Video -->
        <section class="mt-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-400">{{ t('moderation.video') }}</h2>
          <div class="mt-2 flex gap-4 rounded-xl border border-white/[0.07] bg-zinc-900/60 p-3">
            <div class="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
              <img
                v-if="item.video_thumbnail && item.video_available"
                :src="imageVariantUrl(item.video_thumbnail, 'sm')"
                alt=""
                class="h-full w-full object-cover"
                :class="item.kind === 'warning' ? 'blur-md' : ''"
              >
            </div>
            <div class="min-w-0">
              <p class="font-semibold">{{ item.video_title }}</p>
              <p class="mt-1 text-xs text-zinc-400">{{ t('moderation.detectedOn', { date: formatDate(item.created_at) }) }}</p>
              <p v-if="item.kind === 'warning' && item.action !== 'none'" class="mt-1 text-xs text-zinc-300">{{ t(`moderation.action.${item.action}`) }}</p>
              <NuxtLink v-if="item.video_available && item.video_id" :to="localePath(`/video/${item.video_id}`)" class="mt-2 inline-block text-sm font-semibold text-sky-300 hover:underline">
                {{ t('moderation.openVideo') }}
              </NuxtLink>
              <p v-else class="mt-2 text-sm text-zinc-500">{{ t('moderation.videoDeleted') }}</p>
              <p v-if="item.video_available && ['removed', 'held'].includes(item.action) && item.state !== 'reversed' && item.state !== 'dismissed'" class="mt-1 text-xs text-zinc-500">{{ t('moderation.onlyYouCanSee') }}</p>
            </div>
          </div>
        </section>

        <!-- Content detections -->
        <section v-if="item.kind === 'warning'" class="mt-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-400">{{ t('moderation.detected') }}</h2>
          <div v-for="detection in contentDetections" :key="detection.category" class="mt-2 rounded-xl border border-white/[0.07] bg-zinc-900/60 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="font-semibold">{{ t(`moderation.category.${detection.category}`) }}</p>
              <span v-if="item.origin !== 'admin' && detection.max_score" class="text-xs text-zinc-500">{{ t('moderation.confidence', { pct: Math.round(detection.max_score * 100) }) }}</span>
            </div>
            <p v-if="detection.whole_video || !detection.segments?.length" class="mt-2 text-sm text-zinc-300">{{ t('moderation.wholeVideo') }}</p>
            <template v-else>
              <!-- Timeline -->
              <div v-if="duration > 0" class="relative mt-3 h-3 overflow-hidden rounded-full bg-white/10" role="img" :aria-label="t('moderation.timeline')">
                <span
                  v-for="(segment, index) in detection.segments"
                  :key="index"
                  class="absolute inset-y-0 bg-red-500"
                  :style="{ left: `${(segment.start / duration) * 100}%`, width: `${Math.max(0.6, ((segment.end - segment.start) / duration) * 100)}%` }"
                />
              </div>
              <p class="mt-3 text-xs font-semibold text-zinc-400">{{ t('moderation.whereItAppears') }}</p>
              <ul class="mt-1.5 flex flex-wrap gap-2">
                <li v-for="(segment, index) in detection.segments" :key="index">
                  <NuxtLink
                    v-if="item.video_available && item.video_id"
                    :to="localePath(`/video/${item.video_id}?t=${Math.floor(segment.start)}`)"
                    class="inline-block rounded-lg border border-white/10 bg-zinc-800 px-2.5 py-1 text-xs tabular-nums text-zinc-200 transition hover:bg-zinc-700"
                    :title="t('moderation.watchAt', { time: formatTimestamp(segment.start) })"
                  >
                    {{ t('moderation.segment', { start: formatTimestamp(segment.start), end: formatTimestamp(segment.end) }) }}
                  </NuxtLink>
                  <span v-else class="inline-block rounded-lg border border-white/10 bg-zinc-800 px-2.5 py-1 text-xs tabular-nums text-zinc-300">
                    {{ t('moderation.segment', { start: formatTimestamp(segment.start), end: formatTimestamp(segment.end) }) }}
                  </span>
                </li>
              </ul>
            </template>
          </div>
        </section>

        <!-- Music detections -->
        <section v-else class="mt-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-400">{{ t('video.musicInVideo') }}</h2>
          <div v-for="(music, index) in musicDetections" :key="index" class="mt-2 flex gap-3 rounded-xl border border-white/[0.07] bg-zinc-900/60 p-3">
            <img v-if="trackLink(music)?.cover_url" :src="imageVariantUrl(trackLink(music)!.cover_url, 'sm')" alt="" class="h-16 w-16 shrink-0 rounded-lg object-cover">
            <div v-else class="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-zinc-800 text-2xl" aria-hidden="true">♪</div>
            <div class="min-w-0">
              <p class="font-semibold">{{ music.title }}</p>
              <p class="text-sm text-zinc-400">{{ music.artist }}</p>
              <p class="mt-1 text-xs tabular-nums text-zinc-400">
                <NuxtLink v-if="item.video_available && item.video_id" :to="localePath(`/video/${item.video_id}?t=${Math.floor(music.start)}`)" class="text-sky-300 hover:underline">
                  {{ t('moderation.musicPlays', { start: formatTimestamp(music.start), end: formatTimestamp(music.end) }) }}
                </NuxtLink>
                <template v-else>{{ t('moderation.musicPlays', { start: formatTimestamp(music.start), end: formatTimestamp(music.end) }) }}</template>
                · {{ t('moderation.musicTrackOffset', { time: formatTimestamp(music.track_start) }) }}
              </p>
              <NuxtLink v-if="trackLink(music)" :to="localePath(`/music/tracks/${trackLink(music)!.slug}`)" class="mt-1 inline-block text-xs font-semibold text-sky-300 hover:underline">
                {{ t('moderation.openTrack') }}
              </NuxtLink>
              <p v-else class="mt-1 text-xs text-zinc-500">{{ t('moderation.unreleasedTrack') }}</p>
            </div>
          </div>
        </section>

        <!-- Moderator note -->
        <section v-if="item.note" class="mt-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-zinc-400">{{ t('moderation.note') }}</h2>
          <p class="mt-2 whitespace-pre-line rounded-xl border border-white/[0.07] bg-zinc-900/60 p-4 text-sm text-zinc-200">{{ item.note }}</p>
        </section>

        <!-- Dates -->
        <p v-if="item.kind === 'warning' && item.issued_at" class="mt-6 text-xs text-zinc-500">
          {{ t('moderation.issued', { date: formatDate(item.issued_at) }) }}
          <template v-if="item.expires_at"> · {{ t(item.state === 'expired' ? 'moderation.expired' : 'moderation.expires', { date: formatDate(item.expires_at) }) }}</template>
          · {{ t(`moderation.origin.${item.origin}`) }}
        </p>

        <!-- Appeal -->
        <section v-if="item.kind === 'warning' && (item.can_appeal || item.appeal_status !== 'none')" class="mt-6 rounded-xl border border-white/[0.07] bg-zinc-900 p-4">
          <h2 class="font-semibold">{{ t('moderation.appeal.title') }}</h2>
          <template v-if="item.appeal_status === 'none'">
            <p class="mt-1 text-sm text-zinc-400">{{ t('moderation.appeal.help') }}</p>
            <textarea
              v-model="appealText"
              rows="4"
              maxlength="2000"
              class="mt-3 w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white"
              :placeholder="t('moderation.appeal.placeholder')"
            />
            <p v-if="appealError" class="mt-2 text-sm text-red-300" role="alert">{{ appealError }}</p>
            <button
              type="button"
              class="mt-3 rounded-full bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-40"
              :disabled="appealing"
              @click="submitAppeal"
            >
              {{ appealing ? t('moderation.appeal.submitting') : t('moderation.appeal.submit') }}
            </button>
          </template>
          <template v-else>
            <p class="mt-2 text-xs font-semibold text-zinc-400">{{ t('moderation.appeal.yours') }}</p>
            <p class="mt-1 whitespace-pre-line text-sm text-zinc-200">{{ item.appeal_text }}</p>
            <p class="mt-3 text-sm" :class="item.appeal_status === 'approved' ? 'text-emerald-300' : item.appeal_status === 'denied' ? 'text-red-300' : 'text-amber-300'">
              {{ t(`moderation.appeal.${item.appeal_status}`) }}
            </p>
            <template v-if="item.appeal_response">
              <p class="mt-3 text-xs font-semibold text-zinc-400">{{ t('moderation.appeal.response') }}</p>
              <p class="mt-1 whitespace-pre-line text-sm text-zinc-200">{{ item.appeal_response }}</p>
            </template>
          </template>
        </section>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#i18n'
import {
  appealModerationCase,
  getModerationCase,
  type ContentDetection,
  type ModerationCase,
  type ModerationCaseResponse,
  type MusicDetection,
} from '~/app/service/moderation'
import { formatTimestamp, moderationStateClass } from '~/app/utils/moderation'
import { imageVariantUrl } from '~/app/utils/media'

type TrackLink = { slug: string, cover_url: string }

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()

const response = ref<(ModerationCaseResponse & { music_tracks?: Record<string, TrackLink> }) | null>(null)
const item = computed<ModerationCase | null>(() => response.value?.case || null)
const loading = ref(true)
const error = ref('')
const appealText = ref('')
const appealError = ref('')
const appealing = ref(false)

useHead(() => ({ title: `${item.value ? t(`moderation.kind.${item.value.kind}`) : t('moderation.title')} - GilTube` }))

const contentDetections = computed(() => (item.value?.kind === 'warning' ? (item.value.detections as ContentDetection[]) : []))
const musicDetections = computed(() => (item.value?.kind === 'music_notice' ? (item.value.detections as MusicDetection[]) : []))
const duration = computed(() => item.value?.video_duration || 0)
const trackLink = (music: MusicDetection) => response.value?.music_tracks?.[music.track_id]

const explanation = computed(() => {
  const value = item.value
  if (!value) return ''
  if (value.kind === 'music_notice') return value.state === 'dismissed' ? t('moderation.musicDismissedText') : t('moderation.musicText')
  switch (value.state) {
    case 'under_review': return t('moderation.underReviewText')
    case 'reversed': return t('moderation.reversedText')
    case 'dismissed': return t('moderation.dismissedText')
    case 'expired': return t('moderation.expiredText')
    default: return t('moderation.warningText')
  }
})

const explanationClass = computed(() => {
  const value = item.value
  if (value?.kind === 'music_notice') return 'border-sky-400/30 bg-sky-500/10 text-sky-100'
  if (value?.state === 'active') return 'border-red-400/30 bg-red-500/10 text-red-100'
  if (value?.state === 'under_review') return 'border-amber-400/30 bg-amber-500/10 text-amber-100'
  return 'border-white/10 bg-white/5 text-zinc-300'
})

const formatDate = (value?: string) => {
  if (!value) return ''
  try {
    return new Date(value).toLocaleDateString(locale.value === 'es' ? 'es-MX' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  } catch {
    return value
  }
}

const load = async () => {
  try {
    response.value = await getModerationCase(String(route.params.id))
  } catch {
    error.value = t('moderation.notFound')
  } finally {
    loading.value = false
  }
}

const submitAppeal = async () => {
  appealError.value = ''
  if (appealText.value.trim().length < 10) {
    appealError.value = t('moderation.appeal.tooShort')
    return
  }
  appealing.value = true
  try {
    const result = await appealModerationCase(String(route.params.id), appealText.value.trim())
    if (response.value) response.value = { ...response.value, case: result.case }
  } catch {
    appealError.value = t('moderation.appeal.failed')
  } finally {
    appealing.value = false
  }
}

onMounted(() => {
  if (!localStorage.getItem('user_id')) {
    router.push(localePath('/login'))
    return
  }
  load()
})
</script>
