<template>
  <div class="gt-media w-full flex items-center justify-center relative">
    <div class="video-player-container w-full bg-black rounded-lg overflow-hidden flex items-center justify-center relative">
      <video ref="videoElement" class="video-js vjs-default-skin" :class="{ 'giltube-clip-mode': props.clipMode, 'giltube-clip-range': hasClipRange }" controls
        preload="auto"></video>

      <div
        v-if="shortcutOverlayVisible"
        class="player-shortcut-overlay"
        :class="`player-shortcut-overlay-${shortcutOverlaySide}`"
        aria-hidden="true"
      >
        <span>{{ shortcutOverlaySymbol }}</span>
      </div>

      <!-- <button
        v-if="isPictureInPictureSupported"
        ref="mobilePiPOverlay"
        type="button"
        class="mobile-pip-overlay"
        aria-label="Picture in picture"
        @click="togglePictureInPicture"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4.75 5.5A2.25 2.25 0 0 1 7 3.25h10A2.25 2.25 0 0 1 19.25 5.5v13A2.25 2.25 0 0 1 17 20.75H7a2.25 2.25 0 0 1-2.25-2.25v-13Zm2.25-.75a.75.75 0 0 0-.75.75v13c0 .41.34.75.75.75h10a.75.75 0 0 0 .75-.75v-13a.75.75 0 0 0-.75-.75H7Zm4.25 8.25c0-.41.34-.75.75-.75h4.5c.41 0 .75.34.75.75v3.5c0 .41-.34.75-.75.75H12a.75.75 0 0 1-.75-.75V13Z" fill="currentColor" />
        </svg>
      </button> -->

      <!-- Custom progress bar overlaid above the control bar (YouTube style) -->
      <div
        ref="progressBarOverlay"
        class="progress-bar-overlay"
        :class="{ 'progress-bar-overlay-locked': controlsLocked }"
        style="position: absolute; bottom: 32px; left: 2px; right: 2px; width: calc(100% - 4px); height: 5px; background-color: rgb(55, 65, 81); cursor: pointer; z-index: 50; pointer-events: auto; border-radius: 4px; overflow: hidden;"
        @mousedown="handleProgressBarInteraction"
        @touchstart="handleProgressBarInteraction"
        @mousemove="handleProgressBarHover"
        @touchmove="handleProgressBarHover"
        @mouseleave="clearProgressBarHover"
        @touchend="clearProgressBarHover"
        @touchcancel="clearProgressBarHover"
      >
        <div
          v-if="bufferedEnd > 0"
          class="buffered-amount"
          style="position: absolute; left: 0; top: 0; height: 100%; background-color: rgb(107, 114, 128); opacity: 0.6;"
          :style="{ width: `${displayBufferedPercent}%` }"
        />
        <div
          class="played-amount"
          style="position: absolute; left: 0; top: 0; height: 100%; background-color: rgb(var(--gt-primary-500)); transition: width 75ms ease;"
          :style="{ width: `${displayProgressPercent}%` }"
        />
        <div
          class="seek-indicator"
          style="position: absolute; top: 50%; width: 12px; height: 12px; background-color: rgb(var(--gt-primary-500)); border-radius: 50%; box-shadow: 0 4px 6px rgba(0,0,0,0.5); opacity: 0; transition: opacity 150ms ease; pointer-events: none;"
          :style="{ left: `${displaySeekPreviewPercent}%`, transform: 'translate(-50%, -50%)' }"
        />
        <div
          v-if="showSeekPreviewLabel"
          class="seek-preview-label"
          :style="{ left: `${displaySeekPreviewPercent}%` }"
        >
          {{ seekPreviewLabel }}
        </div>
      </div>

      <div
        v-if="hasClipRange"
        class="pointer-events-none absolute left-3 top-3 z-20 rounded-full border border-primary-300/30 bg-primary-950/80 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-primary-100 shadow-lg"
      >
        Clip · {{ formatDisplayTime(displayDuration) }}
      </div>

      <Transition name="version-badge">
        <div
          v-if="showVersionBadge"
          class="version-badge pointer-events-none absolute left-3 top-3 z-20"
          :title="t('video.player.versionPlaying', { version: activeVersionLabel })"
        >
          {{ activeVersionLabel }}
        </div>
      </Transition>

      <div
        v-if="hasClipRange"
        class="clip-relative-time-display pointer-events-none absolute bottom-3 left-16 z-40 font-mono text-xs font-semibold text-white"
      >
        {{ formatDisplayTime(displayCurrentTime) }} / {{ formatDisplayTime(displayDuration) }}
      </div>

      <!-- Right-click menu and stats panel; moved inside the player element so they work in fullscreen -->
      <div ref="playerMenusOverlay" class="giltube-player-menus">
        <div
          v-if="contextMenuOpen"
          ref="contextMenuEl"
          class="giltube-context-menu"
          role="menu"
          :style="{ left: `${contextMenuPosition.x}px`, top: `${contextMenuPosition.y}px` }"
          @contextmenu.prevent
          @pointerdown.stop
        >
          <button
            type="button"
            class="giltube-context-menu-item"
            role="menuitemcheckbox"
            :aria-checked="statsOpen"
            @click="toggleStatsPanel"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 20V10m7 10V4m7 16v-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
            <span>{{ t('video.player.stats.menu') }}</span>
            <span v-if="statsOpen" class="giltube-context-menu-check" aria-hidden="true">&#10003;</span>
          </button>
        </div>

        <section
          v-if="statsOpen"
          class="giltube-stats-panel"
          role="dialog"
          :aria-label="t('video.player.stats.title')"
          @pointerdown.stop
          @dblclick.stop
          @contextmenu.stop
        >
          <header class="giltube-stats-header">
            <span>{{ t('video.player.stats.title') }}</span>
            <button type="button" class="giltube-stats-close" :aria-label="t('video.player.stats.close')" @click="closeStatsPanel">&times;</button>
          </header>
          <dl class="giltube-stats-rows">
            <template v-for="row in statsRows" :key="row.key">
              <dt>{{ t(`video.player.stats.${row.key}`) }}</dt>
              <dd>
                <span>{{ row.value }}</span>
                <span v-if="row.meter !== undefined" class="giltube-stats-meter" aria-hidden="true">
                  <span :style="{ width: `${Math.round(row.meter * 100)}%` }" />
                </span>
              </dd>
            </template>
          </dl>
        </section>
      </div>

      <!-- Presence overlay (live only) -->
      <div v-if="isLive && (viewers.length > 0 || anonymousCount > 0)" class="presence-overlay absolute left-3 top-3 bg-black/60 text-white rounded-md p-2 flex items-center gap-3">
        <div class="avatars flex items-center gap-2">
          <div v-for="v in visibleViewers" :key="v.id" class="viewer flex items-center gap-2">
            <AvatarFallback
              :src="v.avatarUrl"
              :name="t('live.viewerFallback')"
              class="h-6 w-6 bg-gray-500 text-[10px]"
            />
          </div>
        </div>
        <div class="text-sm">
          <div v-if="viewers.length > 0">{{ t('video.player.viewerCount', viewers.length, { count: viewers.length }) }}</div>
          <div v-if="anonymousCount > 0">{{ anonText }}</div>
        </div>
      </div>

      <!-- <div v-if="episodeLabel" class="series-episode-label absolute left-3 top-3 rounded bg-black/70 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white">
        {{ episodeLabel }}
      </div> -->

      <div ref="contentRatingOverlay" class="content-card-stack" aria-live="polite">
        <div class="content-rating-overlay content-warning-card" :class="{ 'is-visible': contentCardStage === 'warning' }">
          <span v-if="props.contentWarning" class="content-rating-overlay__descriptors">
            {{ props.contentWarning === 'episode' ? t('contentRating.warningEpisode') : t('contentRating.warningMovie') }}
          </span>
        </div>
        <div class="content-rating-overlay" :class="{ 'is-visible': contentCardStage === 'rating' }">
          <template v-if="contentRatingText.rating">
            <span class="content-rating-overlay__rating">{{ contentRatingText.rating }}</span>
            <span v-if="contentRatingText.descriptors" class="content-rating-overlay__descriptors">{{ contentRatingText.descriptors }}</span>
          </template>
        </div>
      </div>

      <div ref="seriesActionsOverlay" class="series-player-actions flex items-center justify-end gap-3">
        <button
          v-if="showSkipIntroButton"
          type="button"
          class="skip-intro-button rounded bg-white px-4 py-2 text-sm font-semibold text-zinc-950 shadow-lg transition hover:bg-zinc-200"
          :class="{ 'skip-intro-faded': !skipIntroVisible }"
          :tabindex="skipIntroVisible ? 0 : -1"
          @click="skipIntro"
        >
          {{ t('video.player.skipIntro') }}
        </button>
        <button
          v-if="showNextEpisodeOverlay"
          type="button"
          class="rounded bg-white px-4 py-2 text-sm font-semibold text-zinc-950 shadow-lg transition hover:bg-zinc-200"
          @click="emit('nextEpisode')"
        >
          {{ props.nextEpisodeLabel || t('video.player.nextEpisode') }}
        </button>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { localizeTrackLabel } from '~/app/utils/trackLabels'
import { computed, ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import AvatarFallback from '~/app/components/AvatarFallback.vue'
import videojs from 'video.js'
import 'video.js/dist/video-js.css'
import 'videojs-contrib-quality-levels'
import { getMyAccount, updateMyPlaybackLanguages } from '~/app/service/auth'
import { createStyledSubtitles, type StyledSubtitlesController } from './styledSubtitles'

const { t, locale } = useI18n()

const AUDIO_LANGUAGE_STORAGE_KEY = 'giltube_audio_language'
const CAPTION_LANGUAGE_STORAGE_KEY = 'giltube_caption_language'
const HDR_PREFERENCE_STORAGE_KEY = 'giltube_hdr_enabled'
const VERSION_PREFERENCE_STORAGE_KEY = 'giltube_movie_version'

interface Props {
  src?: string
  status?: 'processing' | 'ready' | 'failed' | string
  autoplay?: boolean
  episodeLabel?: string
  introStartSeconds?: number
  introEndSeconds?: number
  hasNextEpisode?: boolean
  nextEpisodeLabel?: string
  startTimeSeconds?: number
  exactStartTime?: boolean
  progressEmitIntervalMs?: number
  controlsLocked?: boolean
  // Standby: mounted and buffering behind the playback intro, but must not
  // start, react to shortcuts or report progress until standby ends.
  standby?: boolean
  clipMode?: boolean
  clipStartSeconds?: number
  clipEndSeconds?: number
  disablePictureInPictureToggle?: boolean
  disableFullscreenToggle?: boolean
  lockAdaptiveQuality?: boolean
  // Shown briefly when a movie or episode starts: { rating: 'TV-MA', descriptors: ['violence'] }
  contentRating?: { rating?: string, descriptors?: string[] } | null
  // Disturbing-content notice shown before the rating card: 'movie' | 'episode'
  contentWarning?: '' | 'movie' | 'episode'
  // Alternate pictures of the same title (IMAX) that share its audio and
  // subtitles: { kind: 'imax', label: 'IMAX', src: '/videos/<id>/versions/imax/master.m3u8' }
  versions?: Array<{ kind: string, label: string, src: string }>
}

const emit = defineEmits<{
  play: []
  pause: []
  seeked: [payload: { currentTime: number }]
  ended: []
  nextEpisode: []
  progress: [payload: { currentTime: number, duration: number }]
  hdrchange: [playing: boolean]
  versionchange: [kind: string]
}>()

const props = withDefaults(defineProps<Props>(), {
  status: 'ready',
  autoplay: true,
  episodeLabel: '',
  introStartSeconds: 0,
  introEndSeconds: 0,
  hasNextEpisode: false,
  nextEpisodeLabel: '',
  startTimeSeconds: 0,
  exactStartTime: false,
  progressEmitIntervalMs: 5000,
  controlsLocked: false,
  standby: false,
  clipMode: false,
  clipStartSeconds: 0,
  clipEndSeconds: 0,
  disablePictureInPictureToggle: false,
  disableFullscreenToggle: false,
  lockAdaptiveQuality: false,
  contentRating: null,
  contentWarning: '',
  versions: () => [],
})

type PresenceViewer = {
  id: string
  avatarUrl?: string
}

const isLive = ref(false)

// HDR titles publish master-hdr.m3u8 (HEVC Main10, fMP4) next to the SDR
// master.m3u8. It is only probed on HDR displays whose browser can decode HEVC
// through MSE; everyone else keeps the tonemapped SDR ladder.
const readHDRPreference = () => {
  try {
    return localStorage.getItem(HDR_PREFERENCE_STORAGE_KEY) !== '0'
  } catch {
    return true
  }
}
const hdrAvailable = ref(false)
const hdrEnabled = ref(readHDRPreference())
const isPlayingHDR = ref(false)
let sourceLoadToken = 0

const supportsHDRPlayback = () => {
  if (typeof window === 'undefined') return false
  if (!window.matchMedia?.('(dynamic-range: high)')?.matches) return false
  const mediaSource = (window as any).ManagedMediaSource || window.MediaSource
  return Boolean(mediaSource?.isTypeSupported?.('video/mp4; codecs="hvc1.2.4.L123.B0"'))
}

const hdrSourceFor = (src: string) => {
  const [path = '', query] = src.split('?')
  if (!/\/master\.m3u8$/i.test(path)) return ''
  return path.replace(/master\.m3u8$/i, 'master-hdr.m3u8') + (query ? `?${query}` : '')
}

const probeHDRSource = async (src: string) => {
  const url = hdrSourceFor(src)
  if (!url || !supportsHDRPlayback()) return ''
  try {
    const response = await fetch(url, { method: 'HEAD', cache: 'no-store' })
    return response.ok ? url : ''
  } catch {
    return ''
  }
}
// SDR titles above 1080p publish master-hevc.m3u8 next to master.m3u8: the
// same ladder with the qualities above 1080p in HEVC (fMP4), which needs
// about a third less bitrate than their H.264 counterparts. Browsers that
// decode HEVC through MSE play it; everyone else keeps master.m3u8. Setting
// localStorage giltube_hevc_enabled to "0" keeps a browser on H.264.
const HEVC_PREFERENCE_STORAGE_KEY = 'giltube_hevc_enabled'
let isPlayingHEVC = false
// Set when the HEVC ladder failed to play, so later titles stay on H.264.
let hevcPlaybackFailed = false

const supportsHEVCPlayback = () => {
  if (typeof window === 'undefined' || hevcPlaybackFailed) return false
  try {
    if (localStorage.getItem(HEVC_PREFERENCE_STORAGE_KEY) === '0') return false
  } catch {
    // No storage: decide on decoder support alone.
  }
  const mediaSource = (window as any).ManagedMediaSource || window.MediaSource
  // The ladder is HEVC Main10 up to 2160p60 (level 5.1), next to H.264.
  return Boolean(mediaSource?.isTypeSupported?.('video/mp4; codecs="hvc1.2.4.L153.B0"'))
    && Boolean(mediaSource?.isTypeSupported?.('video/mp4; codecs="avc1.640028"'))
}

const probeHEVCSource = async (src: string) => {
  const [path = '', query] = src.split('?')
  if (!/\/master\.m3u8$/i.test(path) || !supportsHEVCPlayback()) return ''
  const url = path.replace(/master\.m3u8$/i, 'master-hevc.m3u8') + (query ? `?${query}` : '')
  try {
    const response = await fetch(url, { method: 'HEAD', cache: 'no-store' })
    return response.ok ? url : ''
  } catch {
    return ''
  }
}

// Alternate versions (IMAX) are other masters of the same title; the main
// version is props.src. A version only counts when its master lives inside
// the main video's directory, so a previous title's versions never apply to
// the next one while the page catches up.
const readVersionPreference = () => {
  try {
    return localStorage.getItem(VERSION_PREFERENCE_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}
const preferredVersion = ref(readVersionPreference())
const activeVersion = ref('')
// The main source the player last loaded; version lists for any other source
// belong to a title that is still being swapped in.
let loadedMainSrc = ''
const versionBadgeFlash = ref(false)
let versionBadgeTimer: ReturnType<typeof setTimeout> | null = null
const mainSourceDir = computed(() => {
  const path = String(props.src || '').split('?')[0] || ''
  const slash = path.lastIndexOf('/')
  return slash > 0 ? path.slice(0, slash + 1) : ''
})
const versionChoices = computed(() => {
  const dir = mainSourceDir.value
  if (!dir) return []
  return (props.versions || []).filter(version =>
    version?.kind && version?.src && String(version.src).split('?')[0]!.includes(`${dir}versions/`))
})
const hasVersionChoices = computed(() => versionChoices.value.length > 0)
const activeVersionLabel = computed(() => versionChoices.value.find(version => version.kind === activeVersion.value)?.label || '')
const showVersionBadge = computed(() => Boolean(activeVersionLabel.value) && (controlBarShowing.value || versionBadgeFlash.value))
const pickInitialVersion = () =>
  versionChoices.value.some(version => version.kind === preferredVersion.value) ? preferredVersion.value : ''
// The master to play for the active version (SDR; HDR is probed next to it).
const baseSource = () =>
  versionChoices.value.find(version => version.kind === activeVersion.value)?.src || props.src || ''
const flashVersionBadge = () => {
  if (versionBadgeTimer) clearTimeout(versionBadgeTimer)
  versionBadgeFlash.value = Boolean(activeVersion.value)
  versionBadgeTimer = versionBadgeFlash.value ? setTimeout(() => { versionBadgeFlash.value = false }, 4000) : null
}
const viewers = ref<PresenceViewer[]>([])
const anonymousCount = ref(0)
const visibleViewers = computed(() => viewers.value.slice(0, 6))
const anonText = computed(() => t('video.player.anonymousViewerCount', anonymousCount.value, { count: anonymousCount.value }))

// Progress bar state
const currentTime = ref(0)
const duration = ref(0)
const bufferedEnd = ref(0)
const seekPreviewTime = ref(0)
const isSeekingProgress = ref(false)
const isHoveringProgress = ref(false)
const shortcutOverlayVisible = ref(false)
const shortcutOverlaySymbol = ref('')
const shortcutOverlaySide = ref<'center' | 'left' | 'right'>('center')
const progressBarOverlay = ref<HTMLElement | null>(null)
const seriesActionsOverlay = ref<HTMLElement | null>(null)
const contentRatingOverlay = ref<HTMLElement | null>(null)
// '' → 'warning' (5s, only when flagged) → 'rating' (7s, when rated) → ''
const contentCardStage = ref<'' | 'warning' | 'rating'>('')
let contentRatingShown = false
let contentRatingTimer: ReturnType<typeof setTimeout> | null = null

const contentRatingText = computed(() => {
  const rating = String(props.contentRating?.rating || '').trim()
  const descriptors = (props.contentRating?.descriptors || [])
    .map((key) => t(`contentRating.descriptors.${key}`))
    .join(', ')
  return { rating, descriptors }
})

const hideContentRating = () => {
  contentCardStage.value = ''
  if (contentRatingTimer) {
    clearTimeout(contentRatingTimer)
    contentRatingTimer = null
  }
}

const showContentRatingCard = () => {
  if (!contentRatingText.value.rating) {
    hideContentRating()
    return
  }
  contentCardStage.value = 'rating'
  contentRatingTimer = setTimeout(() => {
    contentCardStage.value = ''
    contentRatingTimer = null
  }, 7000)
}

const showContentRatingOnce = () => {
  const hasWarning = Boolean(props.contentWarning)
  if (contentRatingShown || props.standby || (!hasWarning && !contentRatingText.value.rating)) return
  contentRatingShown = true
  if (contentRatingTimer) clearTimeout(contentRatingTimer)
  if (!hasWarning) {
    showContentRatingCard()
    return
  }
  contentCardStage.value = 'warning'
  contentRatingTimer = setTimeout(showContentRatingCard, 5000)
}
const mobilePiPOverlay = ref<HTMLElement | null>(null)
const isPictureInPictureSupported = ref(false)
const hasClipRange = computed(() => {
  const start = Number(props.clipStartSeconds || 0)
  const end = Number(props.clipEndSeconds || 0)
  return Number.isFinite(start) && Number.isFinite(end) && end > start
})
const clipDisplayStart = computed(() => hasClipRange.value ? Math.max(0, Number(props.clipStartSeconds || 0)) : 0)
const displayDuration = computed(() => {
  if (!hasClipRange.value) return Math.max(0, Number(duration.value || 0))
  return Math.max(0, Number(props.clipEndSeconds || 0) - clipDisplayStart.value)
})
const displayCurrentTime = computed(() => {
  const current = Number(currentTime.value || 0)
  if (!hasClipRange.value) return Math.max(0, current)
  return Math.min(displayDuration.value, Math.max(0, current - clipDisplayStart.value))
})
const displayBufferedEnd = computed(() => {
  const buffered = Number(bufferedEnd.value || 0)
  if (!hasClipRange.value) return Math.max(0, buffered)
  return Math.min(displayDuration.value, Math.max(0, buffered - clipDisplayStart.value))
})
const displaySeekPreviewTime = computed(() => {
  const preview = Number(seekPreviewTime.value || 0)
  if (!hasClipRange.value) return Math.max(0, preview)
  return Math.min(displayDuration.value, Math.max(0, preview - clipDisplayStart.value))
})
const displayProgressPercent = computed(() => {
  const total = Math.max(1, displayDuration.value)
  return Math.min(100, Math.max(0, (displayCurrentTime.value / total) * 100))
})
const displayBufferedPercent = computed(() => {
  const total = Math.max(1, displayDuration.value)
  return Math.min(100, Math.max(0, (displayBufferedEnd.value / total) * 100))
})
const displaySeekPreviewPercent = computed(() => {
  const total = Math.max(1, displayDuration.value)
  return Math.min(100, Math.max(0, (displaySeekPreviewTime.value / total) * 100))
})
const showSeekPreviewLabel = computed(() => !props.controlsLocked && displayDuration.value > 0 && (isHoveringProgress.value || isSeekingProgress.value))
const seekPreviewLabel = computed(() => formatDisplayTime(displaySeekPreviewTime.value))
const showSkipIntroButton = computed(() =>
  props.introEndSeconds > props.introStartSeconds &&
  currentTime.value >= props.introStartSeconds &&
  currentTime.value < props.introEndSeconds
)
// "Skip intro" shows for the first few seconds of the intro, then only while
// the control bar is showing (user active or paused).
const SKIP_INTRO_INITIAL_MS = 5000
const skipIntroWindow = ref(false)
const controlBarShowing = ref(true)
const skipIntroVisible = computed(() => skipIntroWindow.value || controlBarShowing.value)
let skipIntroTimer: ReturnType<typeof setTimeout> | null = null
watch(showSkipIntroButton, (visible) => {
  if (skipIntroTimer) clearTimeout(skipIntroTimer)
  skipIntroTimer = null
  skipIntroWindow.value = visible
  if (visible) {
    skipIntroTimer = setTimeout(() => { skipIntroWindow.value = false }, SKIP_INTRO_INITIAL_MS)
  }
})
const syncControlBarShowing = () => {
  controlBarShowing.value = Boolean(player?.userActive?.() || player?.paused?.())
}
const showNextEpisodeOverlay = computed(() =>
  props.hasNextEpisode &&
  duration.value > 0 &&
  duration.value - currentTime.value <= 45
)

const videoElement = ref<HTMLVideoElement | null>(null)
let player: any = null
let qualityButton: any = null
let audioButton: any = null
let mobileSettingsButton: any = null
let styledSubtitles: StyledSubtitlesController | null = null
let nextEpisodeButton: any = null
const DEFAULT_INACTIVITY_TIMEOUT = 3000
let mobileControlsQuery: MediaQueryList | null = null
let hasAppliedInitialStartTime = false
let lastProgressEmitAt = 0
let applyingProgrammaticPlayback = false
let restoringLockedPlayback = false
let lockedExpectedTime = 0
let lockedExpectedPaused = true
let shortcutOverlayTimer: ReturnType<typeof setTimeout> | null = null
let adaptiveQualityLockTimer: ReturnType<typeof setTimeout> | null = null
let adaptiveQualityLockApplied = false
let lastTapAt = 0
let lastTapSide: 'left' | 'right' | '' = ''
let lastTapX = 0
let lastTapY = 0
const PLAYER_VOLUME_STORAGE_KEY = 'giltube:player-volume'
const PLAYER_MUTED_STORAGE_KEY = 'giltube:player-muted'

declare global {
  interface Window {
    giltubePlayerDebug?: {
      getPlayer: () => any
      dump: () => void
    }
  }
}

const getQualityLevelFrameRate = (level: any) => {
  const candidates = [
    level?.frameRate,
    level?.framerate,
    level?.fps,
    level?.frame_rate,
    level?.attributes?.['FRAME-RATE'],
    level?.attributes?.FRAME_RATE,
    level?.playlist?.attributes?.['FRAME-RATE'],
    level?.playlist?.attributes?.FRAME_RATE
  ]

  if (level?.frameRateNumerator && level?.frameRateDenominator) {
    candidates.push(Number(level.frameRateNumerator) / Number(level.frameRateDenominator))
  }

  for (const candidate of candidates) {
    const fps = Number(candidate)
    if (Number.isFinite(fps) && fps > 0) return fps
  }

  const label = String(level?.label || '')
  const labelFrameRate =
    label.match(/\d+p\s*(\d{2,3})(?:\s*fps)?/i) ||
    label.match(/(\d{2,3})\s*fps/i)
  if (labelFrameRate) {
    const fps = Number(labelFrameRate[1])
    if (Number.isFinite(fps) && fps > 0) return fps
  }

  return 0
}

const getQualityLevelLabel = (level: any, index: number) => {
  let label = ''
  if (level?.label) {
    const match = String(level.label).match(/(\d+p)/)
    label = match ? match[1] : String(level.label)
  } else if (level?.height) {
    label = `${level.height}p`
  } else {
    label = `Quality ${index + 1}`
  }

  const fps = getQualityLevelFrameRate(level)
  if (fps >= 48) {
    label = `${label}${Math.round(fps)}`
  }

  if (isPlayingHDR.value) {
    label = `${label} ${t('video.player.hdr')}`
  }

  return label
}

const countUniqueQualityLevels = (levels: any) => {
  if (!levels || typeof levels.length !== 'number') return 0

  const seen = new Set<string>()
  for (let i = 0; i < levels.length; i++) {
    const level = levels[i]
    const key = [
      level?.height ?? '',
      level?.width ?? '',
      level?.bitrate ?? '',
      level?.label ?? '',
      getQualityLevelFrameRate(level) || ''
    ].join(':')
    seen.add(key)
  }
  return seen.size
}

const clampVolume = (value: unknown) => {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return 1
  return Math.max(0, Math.min(1, numeric))
}

const readSavedPlayerVolume = () => {
  if (typeof window === 'undefined') {
    return { volume: 1, muted: false }
  }
  try {
    const savedVolume = window.localStorage.getItem(PLAYER_VOLUME_STORAGE_KEY)
    const savedMuted = window.localStorage.getItem(PLAYER_MUTED_STORAGE_KEY)
    return {
      volume: clampVolume(savedVolume ?? 1),
      muted: savedMuted === 'true',
    }
  } catch {
    return { volume: 1, muted: false }
  }
}

const persistPlayerVolume = () => {
  if (!player || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PLAYER_VOLUME_STORAGE_KEY, String(clampVolume(player.volume?.() ?? 1)))
    window.localStorage.setItem(PLAYER_MUTED_STORAGE_KEY, String(Boolean(player.muted?.())))
  } catch {
    // Ignore storage failures.
  }
}

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tagName = target.tagName?.toLowerCase()
  return tagName === 'input' || tagName === 'textarea' || tagName === 'select'
}

const isPlayerShortcutTarget = (target: EventTarget | null) => {
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl) return false
  if (target instanceof HTMLElement) {
    return playerEl.contains(target) || target === document.body || target === document.documentElement
  }
  return true
}

const showShortcutOverlay = (symbol: string, side: 'center' | 'left' | 'right' = 'center') => {
  shortcutOverlaySymbol.value = symbol
  shortcutOverlaySide.value = side
  shortcutOverlayVisible.value = false
  if (shortcutOverlayTimer) clearTimeout(shortcutOverlayTimer)
  requestAnimationFrame(() => {
    shortcutOverlayVisible.value = true
    shortcutOverlayTimer = setTimeout(() => {
      shortcutOverlayVisible.value = false
    }, 650)
  })
}

const seekBy = (seconds: number) => {
  if (!player || props.controlsLocked) return false
  const current = Number(player.currentTime?.() || 0)
  const total = Number(player.duration?.() || 0)
  if (!Number.isFinite(current)) return false
  const minTime = hasClipRange.value ? clipDisplayStart.value : 0
  const maxTime = hasClipRange.value && props.clipEndSeconds > clipDisplayStart.value
    ? Number(props.clipEndSeconds)
    : total
  const nextTime = total > 0
    ? Math.max(minTime, Math.min(maxTime, current + seconds))
    : Math.max(minTime, current + seconds)
  player.currentTime(nextTime)
  return true
}

const setVolumeByDelta = (delta: number) => {
  if (!player) return null
  const nextVolume = clampVolume(Number(player.volume?.() || 0) + delta)
  player.volume(nextVolume)
  if (nextVolume > 0 && player.muted?.()) {
    player.muted(false)
  }
  return nextVolume
}

const formatVolumePercent = (volume: number | null | undefined) => {
  const safeVolume = clampVolume(Number(volume || 0))
  return `${Math.round(safeVolume * 100)}%`
}

const formatShortcutTimecode = (seconds: number) => {
  const displaySeconds = hasClipRange.value
    ? Math.max(0, seconds - clipDisplayStart.value)
    : seconds
  return formatDisplayTime(displaySeconds)
}

const toggleCaptions = () => {
  if (!player || typeof player.textTracks !== 'function') return
  const tracks = player.textTracks()
  if (!tracks || typeof tracks.length !== 'number') return

  const captionIndexes: number[] = []
  let activeCaptionIndex = -1
  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i]
    if (!isCaptionTrack(track)) continue
    captionIndexes.push(i)
    if (track.mode === 'showing') {
      activeCaptionIndex = i
    }
  }

  if (!captionIndexes.length) return

  if (activeCaptionIndex >= 0) {
    tracks[activeCaptionIndex].mode = 'disabled'
    return
  }

  tracks[captionIndexes[0]].mode = 'showing'
}

const handleKeyboardShortcuts = (event: KeyboardEvent) => {
  if (!player || props.standby || isEditableTarget(event.target) || !isPlayerShortcutTarget(event.target)) return
  if (event.metaKey || event.ctrlKey || event.altKey) return

  const normalizedKey = event.key.toLowerCase()

  if (normalizedKey === ' ' || normalizedKey === 'spacebar' || normalizedKey === 'k') {
    event.preventDefault()
    if (player.paused?.()) {
      void player.play?.()
      showShortcutOverlay(t('video.player.play').toUpperCase())
    } else {
      player.pause?.()
      showShortcutOverlay(t('video.player.pause').toUpperCase())
    }
    return
  }

  if (normalizedKey === 'arrowleft') {
    event.preventDefault()
    if (seekBy(-5)) showShortcutOverlay('-5', 'left')
    return
  }

  if (normalizedKey === 'arrowright') {
    event.preventDefault()
    if (seekBy(5)) showShortcutOverlay('+5', 'right')
    return
  }

  if (normalizedKey === 'j') {
    event.preventDefault()
    if (seekBy(-10)) showShortcutOverlay('-10', 'left')
    return
  }

  if (normalizedKey === 'l') {
    event.preventDefault()
    if (seekBy(10)) showShortcutOverlay('+10', 'right')
    return
  }

  if (normalizedKey === 'arrowup') {
    event.preventDefault()
    const nextVolume = setVolumeByDelta(0.05)
    showShortcutOverlay(formatVolumePercent(nextVolume))
    return
  }

  if (normalizedKey === 'arrowdown') {
    event.preventDefault()
    const nextVolume = setVolumeByDelta(-0.05)
    showShortcutOverlay(formatVolumePercent(nextVolume))
    return
  }

  if (normalizedKey === 'm') {
    event.preventDefault()
    const nextMuted = !player.muted?.()
    player.muted?.(nextMuted)
    showShortcutOverlay(t(nextMuted ? 'video.player.mute' : 'video.player.sound').toUpperCase())
    return
  }

  if (normalizedKey === 'f' && !props.disableFullscreenToggle) {
    event.preventDefault()
    if (player.isFullscreen?.()) {
      player.exitFullscreen?.()
    } else {
      player.requestFullscreen?.()
    }
    showShortcutOverlay(t('video.player.fullscreen').toUpperCase())
    return
  }

  if (normalizedKey === 'c') {
    event.preventDefault()
    toggleCaptions()
    showShortcutOverlay('CC')
    return
  }

  if (/^[0-9]$/.test(normalizedKey)) {
    event.preventDefault()
    if (props.controlsLocked) return
    const total = Number(player.duration?.() || 0)
    if (total <= 0) return
    const percent = Number(normalizedKey) / 10
    const minTime = hasClipRange.value ? clipDisplayStart.value : 0
    const seekableDuration = hasClipRange.value ? displayDuration.value : total
    const destination = minTime + seekableDuration * percent
    player.currentTime(destination)
    showShortcutOverlay(formatShortcutTimecode(destination))
  }
}

const updateQualityButtonVisibility = () => {
  if (!player || !qualityButton || typeof player.qualityLevels !== 'function') return

  if (isMobileControlsWidth()) {
    qualityButton.hide()
    const menu = qualityButton.menu
    if (menu) {
      menu.classList.remove('vjs-open')
    }
    return
  }

  const levels = player.qualityLevels()
  const levelCount = countUniqueQualityLevels(levels)

  if (levelCount > 1 || hdrAvailable.value || hasVersionChoices.value) {
    qualityButton.show()
  } else {
    qualityButton.hide()
    const menu = qualityButton.menu
    if (menu) {
      menu.classList.remove('vjs-open')
    }
  }
}

// Video.js empties the quality list without any event when a source is
// replaced, and the levels of the next one can arrive before or after our
// listeners see it. Re-check for a while after every load so the selector
// (and its menu) always match the levels that are actually there.
let qualityRecheckTimers: ReturnType<typeof setTimeout>[] = []

const syncQualityControls = () => {
  if (!player) return
  const levels = player.qualityLevels?.()
  if (qualityButton?.menu && levels) {
    const built = qualityButton.menu.querySelectorAll('[data-level-index]').length
    if (built !== levels.length) {
      if (levels.length) qualityButton.buildMenu?.()
      else qualityButton.menu.innerHTML = ''
    }
  }
  updateQualityButtonVisibility()
  updateMobileSettingsButtonVisibility()
}

const clearQualityRechecks = () => {
  qualityRecheckTimers.forEach(clearTimeout)
  qualityRecheckTimers = []
}

const scheduleQualityRechecks = () => {
  clearQualityRechecks()
  qualityRecheckTimers = [300, 1000, 2500, 5000, 10000, 20000].map(ms => setTimeout(syncQualityControls, ms))
}

const countSelectableAudioTracks = (tracks: any) => {
  if (!tracks || typeof tracks.length !== 'number') return 0
  let count = 0
  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i]
    if (track?.kind !== 'metadata') {
      count++
    }
  }
  return count
}

const updateAudioButtonVisibility = () => {
  if (!player || !audioButton || typeof player.audioTracks !== 'function') return

  if (isMobileControlsWidth()) {
    audioButton.hide()
    audioButton.closeMenu?.()
    return
  }

  // Audio & subtitles: worth showing for a choice of audio or any subtitles.
  if (countSelectableAudioTracks(player.audioTracks()) > 1 || countCaptionTracks() > 0) {
    audioButton.show()
  } else {
    audioButton.hide()
    audioButton.closeMenu?.()
  }
}

const countCaptionTracks = () => {
  if (!player || typeof player.textTracks !== 'function') return 0
  const tracks = player.textTracks()
  if (!tracks || typeof tracks.length !== 'number') return 0

  let count = 0
  for (let i = 0; i < tracks.length; i++) {
    if (isCaptionTrack(tracks[i])) {
      count++
    }
  }
  return count
}

const updateMobileSettingsButtonVisibility = () => {
  if (!player || !mobileSettingsButton) return

  if (!isMobileControlsWidth()) {
    mobileSettingsButton.hide()
    if (mobileSettingsButton.menu) {
      mobileSettingsButton.menu.classList.remove('vjs-open')
    }
    return
  }

  const levels = typeof player.qualityLevels === 'function' ? player.qualityLevels() : null
  const tracks = typeof player.audioTracks === 'function' ? player.audioTracks() : null
  const hasSettings =
    countUniqueQualityLevels(levels) > 1 ||
    hdrAvailable.value ||
    hasVersionChoices.value ||
    countSelectableAudioTracks(tracks) > 1 ||
    countCaptionTracks() > 0

  if (hasSettings) {
    mobileSettingsButton.show()
    mobileSettingsButton.buildMenu?.()
  } else {
    mobileSettingsButton.hide()
  }
}

const nativeCaptionsControlSelectors = '.vjs-subs-caps-button, .vjs-captions-button, .vjs-subtitles-button'

const collapseNativeCaptionsControl = () => {
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl) return

  const shouldCollapse = isMobileControlsWidth()
  playerEl.querySelectorAll(nativeCaptionsControlSelectors).forEach((node) => {
    const el = node as HTMLElement
    el.classList.toggle('giltube-mobile-native-track-hidden', shouldCollapse)
    if (shouldCollapse) {
      el.style.setProperty('display', 'none', 'important')
      el.style.setProperty('width', '0', 'important')
      el.style.setProperty('min-width', '0', 'important')
      el.style.setProperty('flex', '0 0 0', 'important')
      el.style.setProperty('margin', '0', 'important')
      el.style.setProperty('padding', '0', 'important')
      el.style.setProperty('overflow', 'hidden', 'important')
    } else {
      el.classList.remove('giltube-mobile-native-track-hidden')
      el.style.removeProperty('display')
      el.style.removeProperty('width')
      el.style.removeProperty('min-width')
      el.style.removeProperty('flex')
      el.style.removeProperty('margin')
      el.style.removeProperty('padding')
      el.style.removeProperty('overflow')
    }
  })
}

const isMobileControlsWidth = () => {
  if (typeof window === 'undefined') return false
  mobileControlsQuery ||= window.matchMedia('(max-width: 768px)')
  return mobileControlsQuery.matches
}

const updateResponsiveControls = () => {
  updateQualityButtonVisibility()
  updateAudioButtonVisibility()
  updateMobileSettingsButtonVisibility()
  collapseNativeCaptionsControl()
}

const startMobileControlsWatcher = () => {
  if (typeof window === 'undefined') return
  mobileControlsQuery ||= window.matchMedia('(max-width: 768px)')
  if (typeof mobileControlsQuery.addEventListener === 'function') {
    mobileControlsQuery.addEventListener('change', updateResponsiveControls)
  } else if (typeof mobileControlsQuery.addListener === 'function') {
    mobileControlsQuery.addListener(updateResponsiveControls)
  }
}

const stopMobileControlsWatcher = () => {
  if (!mobileControlsQuery) return
  if (typeof mobileControlsQuery.removeEventListener === 'function') {
    mobileControlsQuery.removeEventListener('change', updateResponsiveControls)
  } else if (typeof mobileControlsQuery.removeListener === 'function') {
    mobileControlsQuery.removeListener(updateResponsiveControls)
  }
}

const resetAudioButtonMenu = () => {
  audioButton?.closeMenu?.()
  if (audioButton?.menu) audioButton.menu.innerHTML = ''
}

const dumpPlayerDebugState = () => {
  if (!player) return

  const controlBar = player.controlBar?.el?.()
  const playerEl = player.el?.()
  const levels = player.qualityLevels?.()
  const computed = controlBar ? window.getComputedStyle(controlBar) : null
  const rect = controlBar?.getBoundingClientRect?.()
  const sampleX = rect ? rect.left + rect.width / 2 : 0
  const sampleY = rect ? rect.top + rect.height / 2 : 0
  const topElement = rect ? document.elementFromPoint(sampleX, sampleY) as HTMLElement | null : null
  const controlSamples = controlBar
    ? Array.from(controlBar.querySelectorAll('.vjs-control')).slice(0, 6).map((el) => {
        const node = el as HTMLElement
        const style = window.getComputedStyle(node)
        return {
          tag: node.tagName,
          classes: node.className,
          text: node.textContent?.trim()?.slice(0, 40) || '',
          color: style.color,
          opacity: style.opacity,
          visibility: style.visibility,
          display: style.display,
          zIndex: style.zIndex
        }
      })
    : []

  console.log('[giltube-player]', {
    isFullscreen: player.isFullscreen?.(),
    userActive: player.userActive?.(),
    paused: player.paused?.(),
    controlBarClasses: controlBar?.className,
    playerClasses: playerEl?.className,
    controlBarDisplay: computed?.display,
    controlBarOpacity: computed?.opacity,
    controlBarVisibility: computed?.visibility,
    controlBarHeight: computed?.height,
    controlBarBackground: computed?.backgroundImage || computed?.backgroundColor,
    controlBarColor: computed?.color,
    controlBarZIndex: computed?.zIndex,
    controlBarPointerEvents: computed?.pointerEvents,
    controlBarRect: rect ? {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      bottom: rect.bottom
    } : null,
    topElementTag: topElement?.tagName,
    topElementClasses: topElement?.className,
    topElementOpacity: topElement ? window.getComputedStyle(topElement).opacity : null,
    controlSamples,
    qualityLevels: countUniqueQualityLevels(levels),
    rawQualityLevels: levels?.length ?? null,
    qualityButtonHidden: qualityButton?.hasClass?.('vjs-hidden') ?? null,
    mobileControls: isMobileControlsWidth(),
    currentSrc: player.currentSrc?.(),
    vhsRepresentations: player.tech?.({ IWillNotUseThisInPlugins: true })?.vhs?.representations?.()?.length ?? null,
    audioTracks: Array.from({ length: player.audioTracks?.()?.length || 0 }, (_, i) => {
      const track = player.audioTracks()[i]
      return `${track.language || track.label}:${track.enabled ? 'on' : 'off'}`
    })
  })
}

// In full screen, pointer, wheel and key activity anywhere in the document
// counts as user activity. video.js only listens for moves over the player
// element; wherever full-screen events land, they now show the controls,
// which then hide after the normal inactivity timeout.
const FULLSCREEN_ACTIVITY_EVENTS = ['pointermove', 'pointerdown', 'wheel', 'keydown'] as const

const reportFullscreenActivity = () => {
  if (player?.isFullscreen?.()) player.reportUserActivity?.()
}

const syncFullscreenActivityListeners = () => {
  const fullscreen = Boolean(player?.isFullscreen?.())
  for (const name of FULLSCREEN_ACTIVITY_EVENTS) {
    document.removeEventListener(name, reportFullscreenActivity, true)
    if (fullscreen) document.addEventListener(name, reportFullscreenActivity, { capture: true, passive: true })
  }
}

const inferSourceType = (src: string) => {
  const normalized = (src.split('?')[0] ?? src).toLowerCase()
  if (normalized.endsWith('.m3u8')) {
    return 'application/x-mpegURL'
  }
  if (normalized.endsWith('.mp4') || normalized.endsWith('.m4v')) {
    return 'video/mp4'
  }
  if (normalized.endsWith('.webm')) {
    return 'video/webm'
  }
  if (normalized.endsWith('.mov')) {
    return 'video/quicktime'
  }
  return 'application/x-mpegURL'
}

const reorderControlBar = () => {
  if (!player) return

  const controlBarEl = player.controlBar?.el?.() as HTMLElement | undefined
  if (!controlBarEl) return

  // Remove skip buttons from DOM
  const skipBackwardBtn = controlBarEl.querySelector('[class*="skip-backward"]')
  const skipForwardBtn = controlBarEl.querySelector('[class*="skip-forward"]')
  if (skipBackwardBtn) skipBackwardBtn.remove()
  if (skipForwardBtn) skipForwardBtn.remove()

  let leftGroup = controlBarEl.querySelector('.giltube-control-group-left') as HTMLElement | null
  let spacer = controlBarEl.querySelector('.giltube-control-group-spacer') as HTMLElement | null
  let rightGroup = controlBarEl.querySelector('.giltube-control-group-right') as HTMLElement | null

  if (!leftGroup) {
    leftGroup = document.createElement('div')
    leftGroup.className = 'giltube-control-group giltube-control-group-left'
  }
  if (!spacer) {
    spacer = document.createElement('div')
    spacer.className = 'giltube-control-group giltube-control-group-spacer'
  }
  if (!rightGroup) {
    rightGroup = document.createElement('div')
    rightGroup.className = 'giltube-control-group giltube-control-group-right'
  }

  if (!leftGroup.parentElement) {
    controlBarEl.insertBefore(leftGroup, controlBarEl.firstChild)
  }
  if (!spacer.parentElement) {
    controlBarEl.insertBefore(spacer, controlBarEl.firstChild?.nextSibling ?? null)
  }
  if (!rightGroup.parentElement) {
    controlBarEl.appendChild(rightGroup)
  }

  const playControl = controlBarEl.querySelector('.vjs-play-control')
  const volumePanel = controlBarEl.querySelector('.vjs-volume-panel')
  const currentTime = controlBarEl.querySelector('.vjs-current-time')
  const timeDivider = controlBarEl.querySelector('.vjs-time-divider')
  const duration = controlBarEl.querySelector('.vjs-duration')
  const pipControl = controlBarEl.querySelector('.vjs-picture-in-picture-control') || controlBarEl.querySelector('.vjs-picture-in-picture-toggle')
  const fullscreenControl = controlBarEl.querySelector('.vjs-fullscreen-control')
  const captionsControl =
    controlBarEl.querySelector('.vjs-subs-caps-button') ||
    controlBarEl.querySelector('.vjs-captions-button') ||
    controlBarEl.querySelector('.vjs-subtitles-button')
  const qualityControl = qualityButton?.el?.() as HTMLElement | undefined
  const audioControl = audioButton?.el?.() as HTMLElement | undefined
  const mobileSettingsControl = mobileSettingsButton?.el?.() as HTMLElement | undefined
  const nextControl = nextEpisodeButton?.el?.() as HTMLElement | undefined

  ;[playControl, volumePanel, currentTime, timeDivider, duration].filter(Boolean).forEach((node) => {
    leftGroup!.appendChild(node as HTMLElement)
  })

  ;[nextControl, mobileSettingsControl, audioControl, captionsControl, pipControl, fullscreenControl, qualityControl].filter(Boolean).forEach((node) => {
    rightGroup!.appendChild(node as HTMLElement)
  })
}

const formatDisplayTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(Number(seconds || 0)))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`
}

const syncClipTimeDisplays = () => {
  if (!hasClipRange.value) return
  if (!player) return
  const controlBarEl = player.controlBar?.el?.() as HTMLElement | undefined
  if (!controlBarEl) return

  const currentTimeDisplay = controlBarEl.querySelector('.vjs-current-time-display') as HTMLElement | null
  const durationDisplay = controlBarEl.querySelector('.vjs-duration-display') as HTMLElement | null
  if (!currentTimeDisplay || !durationDisplay) return

  currentTimeDisplay.textContent = formatDisplayTime(displayCurrentTime.value)
  durationDisplay.textContent = formatDisplayTime(displayDuration.value)
}

const skipIntro = () => {
  if (!player || props.introEndSeconds <= props.introStartSeconds) return
  player.currentTime(props.introEndSeconds)
}

const createNextEpisodeButton = () => {
  const Button = videojs.getComponent('Button')

  class NextEpisodeButton extends Button {
    constructor(playerRef: any, options: any) {
      super(playerRef, options)
      this.addClass('vjs-next-episode-button')
      this.controlText(t('video.player.nextEpisode'))
      setTimeout(() => {
        const el = this.el()
        if (el) {
          el.innerHTML = `<span class="vjs-icon-placeholder" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M5 6.75v10.5c0 .6.67.96 1.17.62L13.5 13v4.25c0 .6.67.96 1.17.62l7.5-5.25a.75.75 0 0 0 0-1.24l-7.5-5.25a.75.75 0 0 0-1.17.62V11L6.17 6.13A.75.75 0 0 0 5 6.75Z" fill="currentColor"/></svg></span><span class="vjs-control-text">${t('video.player.nextEpisode')}</span>`
        }
      }, 0)
    }

    handleClick() {
      emit('nextEpisode')
    }
  }

  videojs.registerComponent('NextEpisodeButton', NextEpisodeButton)
  return 'NextEpisodeButton'
}

const getAudioTrackLabel = (track: any, index: number) => {
  const fallback = `${t('video.player.audio')} ${index + 1}`
  const label = track?.label || track?.language || fallback
  return localizeTrackLabel(String(label).trim(), locale.value) || fallback
}

// The "Audio & subtitles" control: one button opening a two-column panel
// (audio tracks | subtitle tracks, each scrolling on its own) above the
// control bar, plus the styled-subtitles switch. Phone widths use the
// settings sheet instead. Kept as `AudioButton`/`audioButton` so the track
// preference, reload and visibility code keeps working.
const TRACKS_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 0 0-9 9v6.5A2.5 2.5 0 0 0 5.5 21H7a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H5v-1a7 7 0 0 1 14 0v1h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1.5a2.5 2.5 0 0 0 2.5-2.5V12a9 9 0 0 0-9-9Z" fill="currentColor"/></svg>'
const CHECK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.2 16.6 4.9 12.3l-1.4 1.4 5.7 5.7L20.5 8.1l-1.4-1.4z" fill="currentColor"/></svg>'

const escapeMenuText = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

const createAudioButton = () => {
  const Button = videojs.getComponent('Button')

  class AudioButton extends Button {
    menu: HTMLElement | null = null
    audioTracks: any = null
    keepActiveTimer: ReturnType<typeof setInterval> | null = null
    onOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (this.menu?.contains(target) || this.el()?.contains(target)) return
      this.closeMenu()
      // A click on the video while the panel is open only closes the panel:
      // swallow that click before the player toggles playback.
      const playerEl = this.player_?.el?.() as HTMLElement | undefined
      const controlBar = this.player_?.controlBar?.el?.() as HTMLElement | undefined
      if (!playerEl?.contains(target) || controlBar?.contains(target)) return
      const swallow = (click: Event) => {
        click.stopPropagation()
        click.preventDefault()
      }
      playerEl.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => playerEl.removeEventListener('click', swallow, { capture: true }), 600)
    }
    onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.isOpen()) {
        event.stopPropagation()
        this.closeMenu()
        ;(this.el() as HTMLElement | null)?.focus?.()
      }
    }

    constructor(playerRef: any, options: any) {
      super(playerRef, options)
      this.addClass('vjs-audio-button')
      this.addClass('vjs-tracks-button')
      this.controlText(t('video.player.audioAndSubtitles'))
      this.audioTracks = playerRef.audioTracks?.()

      setTimeout(() => {
        const el = this.el() as HTMLElement | null
        if (el) {
          el.innerHTML = `<span class="vjs-icon-placeholder" aria-hidden="true">${TRACKS_ICON}</span><span class="vjs-control-text">${escapeMenuText(t('video.player.audioAndSubtitles'))}</span>`
          el.setAttribute('aria-haspopup', 'dialog')
          el.setAttribute('aria-expanded', 'false')
        }
      }, 0)

      const rebuild = () => {
        if (this.isOpen()) this.buildMenu()
        updateAudioButtonVisibility()
      }
      this.audioTracks?.on?.('addtrack', rebuild)
      this.audioTracks?.on?.('removetrack', rebuild)
      this.audioTracks?.on?.('change', () => this.updateMenuSelection())
      const textTracks = playerRef.textTracks?.()
      textTracks?.on?.('addtrack', rebuild)
      textTracks?.on?.('removetrack', rebuild)
      textTracks?.on?.('change', () => this.updateMenuSelection())
    }

    isOpen() {
      return Boolean(this.menu?.classList.contains('vjs-open'))
    }

    captionTracks() {
      const tracks = this.player_?.textTracks?.()
      const list: any[] = []
      for (let i = 0; i < (tracks?.length || 0); i++) {
        if (isCaptionTrack(tracks[i])) list.push(tracks[i])
      }
      return list
    }

    audioTrackList() {
      const list: Array<{ track: any, index: number }> = []
      for (let i = 0; i < (this.audioTracks?.length || 0); i++) {
        if (this.audioTracks[i]?.kind !== 'metadata') list.push({ track: this.audioTracks[i], index: i })
      }
      return list
    }

    hasChoices() {
      return this.audioTrackList().length > 1 || this.captionTracks().length > 0
    }

    item(label: string, onSelect: () => void, dataset: Record<string, string>) {
      const item = videojs.dom.createEl('button', {
        className: 'vjs-tracks-item',
        type: 'button',
        innerHTML: `<span class="vjs-tracks-check">${CHECK_ICON}</span><span class="vjs-tracks-label">${escapeMenuText(label)}</span>`
      }) as HTMLButtonElement
      item.setAttribute('role', 'menuitemradio')
      Object.assign(item.dataset, dataset)
      item.onclick = (event) => {
        event.preventDefault()
        event.stopPropagation()
        onSelect()
        this.updateMenuSelection()
      }
      return item
    }

    column(kind: string, title: string) {
      const column = videojs.dom.createEl('section', { className: `vjs-tracks-column vjs-tracks-column-${kind}` }) as HTMLElement
      const heading = videojs.dom.createEl('h3', { className: 'vjs-tracks-heading', textContent: title }) as HTMLElement
      const list = videojs.dom.createEl('div', { className: 'vjs-tracks-list' }) as HTMLElement
      list.setAttribute('role', 'menu')
      list.setAttribute('aria-label', title)
      column.append(heading, list)
      return { column, list }
    }

    buildMenu() {
      const playerEl = this.player_?.el?.() as HTMLElement | undefined
      if (!playerEl) return
      if (!this.menu) {
        this.menu = videojs.dom.createEl('div', { className: 'vjs-tracks-panel' }) as HTMLElement
        this.menu.setAttribute('role', 'dialog')
        this.menu.setAttribute('aria-label', t('video.player.audioAndSubtitles'))
        // Clicks inside the panel must not reach the player (play/pause).
        for (const type of ['click', 'pointerdown', 'mousedown', 'touchstart', 'dblclick']) {
          this.menu.addEventListener(type, (event) => event.stopPropagation())
        }
      }
      if (this.menu.parentElement !== playerEl) playerEl.appendChild(this.menu)
      this.menu.innerHTML = ''

      const columns = videojs.dom.createEl('div', { className: 'vjs-tracks-columns' }) as HTMLElement
      const audio = this.audioTrackList()
      if (audio.length > 1) {
        const { column, list } = this.column('audio', t('video.player.audio'))
        for (const { track, index } of audio) {
          list.appendChild(this.item(getAudioTrackLabel(track, index), () => {
            for (let j = 0; j < this.audioTracks.length; j++) this.audioTracks[j].enabled = j === index
            persistSelectedAudioLanguage()
          }, { audioIndex: String(index) }))
        }
        columns.appendChild(column)
      }

      const captions = this.captionTracks()
      if (captions.length) {
        const { column, list } = this.column('subtitles', t('video.player.subtitles'))
        list.appendChild(this.item(t('video.player.off'), () => {
          captions.forEach((track) => { track.mode = 'disabled' })
        }, { captionIndex: '-1' }))
        captions.forEach((track, index) => {
          list.appendChild(this.item(getTextTrackLabel(track, index), () => {
            captions.forEach((candidate) => { candidate.mode = candidate === track ? 'showing' : 'disabled' })
            persistSelectedCaptionLanguage()
          }, { captionIndex: String(index) }))
        })
        columns.appendChild(column)
      }
      columns.classList.toggle('vjs-tracks-columns-single', columns.children.length < 2)
      this.menu.appendChild(columns)

      if (styledSubtitles?.available()) {
        const footer = videojs.dom.createEl('div', { className: 'vjs-tracks-footer' }) as HTMLElement
        const toggle = videojs.dom.createEl('button', {
          className: 'vjs-tracks-switch',
          type: 'button',
          innerHTML: `<span class="vjs-tracks-switch-label">${escapeMenuText(t('video.player.styledSubtitles'))}<small>${escapeMenuText(t('video.player.styledSubtitlesHint'))}</small></span><span class="vjs-tracks-switch-track" aria-hidden="true"><span></span></span>`
        }) as HTMLButtonElement
        toggle.setAttribute('role', 'switch')
        toggle.onclick = (event) => {
          event.preventDefault()
          event.stopPropagation()
          styledSubtitles?.setEnabled(!styledSubtitles.enabled())
          this.updateMenuSelection()
        }
        footer.appendChild(toggle)
        this.menu.appendChild(footer)
      }
      this.updateMenuSelection()
    }

    updateMenuSelection() {
      if (!this.menu) return
      const captions = this.captionTracks()
      const showing = captions.findIndex((track) => track.mode === 'showing')
      this.menu.querySelectorAll<HTMLElement>('.vjs-tracks-item').forEach((item) => {
        let selected = false
        if (item.dataset.audioIndex !== undefined) selected = Boolean(this.audioTracks?.[Number(item.dataset.audioIndex)]?.enabled)
        if (item.dataset.captionIndex !== undefined) selected = Number(item.dataset.captionIndex) === showing
        item.classList.toggle('vjs-selected', selected)
        item.setAttribute('aria-checked', String(selected))
      })
      const toggle = this.menu.querySelector('.vjs-tracks-switch')
      toggle?.setAttribute('aria-checked', String(Boolean(styledSubtitles?.enabled())))
    }

    openMenu() {
      this.buildMenu()
      if (!this.menu) return
      this.menu.classList.add('vjs-open')
      ;(this.el() as HTMLElement | null)?.setAttribute('aria-expanded', 'true')
      // Start each list at its current choice.
      this.menu.querySelectorAll<HTMLElement>('.vjs-tracks-list').forEach((list) => {
        const selected = list.querySelector<HTMLElement>('.vjs-selected')
        if (selected) list.scrollTop = Math.max(0, selected.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2)
      })
      // Keep the controls up while the panel is open.
      this.player_?.userActive?.(true)
      if (this.keepActiveTimer) clearInterval(this.keepActiveTimer)
      this.keepActiveTimer = setInterval(() => this.player_?.userActive?.(true), 1000)
      document.addEventListener('pointerdown', this.onOutsidePointerDown, true)
      document.addEventListener('keydown', this.onKeydown, true)
    }

    closeMenu() {
      this.menu?.classList.remove('vjs-open')
      ;(this.el() as HTMLElement | null)?.setAttribute('aria-expanded', 'false')
      if (this.keepActiveTimer) clearInterval(this.keepActiveTimer)
      this.keepActiveTimer = null
      document.removeEventListener('pointerdown', this.onOutsidePointerDown, true)
      document.removeEventListener('keydown', this.onKeydown, true)
    }

    toggleMenu() {
      if (this.isOpen()) this.closeMenu()
      else this.openMenu()
    }

    handleClick() {
      if (!this.hasChoices()) return
      this.toggleMenu()
    }

    handleTap(event: Event) {
      if (event) {
        event.preventDefault()
        event.stopPropagation()
      }
      this.handleClick()
    }

    dispose() {
      this.closeMenu()
      this.menu?.remove()
      this.menu = null
      super.dispose()
    }
  }

  videojs.registerComponent('AudioButton', AudioButton)
  return 'AudioButton'
}

const getTextTrackLabel = (track: any, index: number) => {
  const label = track?.label || track?.language || `Caption ${index + 1}`
  return localizeTrackLabel(String(label).trim(), locale.value) || `Caption ${index + 1}`
}

const isCaptionTrack = (track: any) => track?.kind === 'subtitles' || track?.kind === 'captions'

const normalizeTrackLanguage = (value: unknown) => String(value || '').trim().toLowerCase().replaceAll('_', '-')

const trackLanguage = (track: any) => normalizeTrackLanguage(track?.language || track?.srclang)

const languageMatches = (candidate: string, preferred: string) => {
  if (!candidate || !preferred) return false
  if (candidate === preferred) return true
  return candidate.split('-')[0] === preferred.split('-')[0]
}

let preferredAudioLanguage = process.client ? normalizeTrackLanguage(localStorage.getItem(AUDIO_LANGUAGE_STORAGE_KEY)) : ''
let preferredCaptionLanguage = process.client ? normalizeTrackLanguage(localStorage.getItem(CAPTION_LANGUAGE_STORAGE_KEY)) : ''
let applyingTrackPreferences = false
let trackPreferencesReady = false
// VHS only fills the quality list (and its manual-selection API) once the
// default audio playlist has loaded. Switching audio before that disposes the
// pending loader, so the levels never arrive and the quality selector stays
// hidden. Hold the preferred-audio switch until the levels (or metadata) are in.
let audioSwitchReady = false
let trackPreferenceApplyTimer: ReturnType<typeof setTimeout> | null = null
let trackPreferenceSaveTimer: ReturnType<typeof setTimeout> | null = null

const applyPreferredTrackLanguages = () => {
  if (!player) return
  applyingTrackPreferences = true

  const audioTracks = player.audioTracks?.()
  if (audioSwitchReady && preferredAudioLanguage && audioTracks?.length) {
    const candidates: any[] = []
    for (let i = 0; i < audioTracks.length; i++) {
      if (audioTracks[i]?.kind !== 'metadata') candidates.push(audioTracks[i])
    }
    const preferred = candidates.find(track => trackLanguage(track) === preferredAudioLanguage)
      || candidates.find(track => languageMatches(trackLanguage(track), preferredAudioLanguage))
    const fallback = candidates.find(track => Boolean(track?.default))
      || candidates.find(track => Boolean(track?.enabled))
      || candidates[0]
    const selected = preferred || fallback
    if (selected) {
      candidates.forEach(track => { track.enabled = track === selected })
    }
  }

  const textTracks = player.textTracks?.()
  if (preferredCaptionLanguage && textTracks?.length) {
    const captions: any[] = []
    for (let i = 0; i < textTracks.length; i++) {
      if (isCaptionTrack(textTracks[i])) captions.push(textTracks[i])
    }
    const preferred = captions.find(track => trackLanguage(track) === preferredCaptionLanguage)
      || captions.find(track => languageMatches(trackLanguage(track), preferredCaptionLanguage))
    const fallback = captions.find(track => Boolean(track?.default))
      || captions.find(track => track?.mode === 'showing')
      || captions[0]
    const selected = preferred || fallback
    if (selected) {
      captions.forEach(track => { track.mode = track === selected ? 'showing' : 'disabled' })
    }
  }

  applyingTrackPreferences = false
  audioButton?.updateMenuSelection?.()
  mobileSettingsButton?.buildMenu?.()
}

const markAudioSwitchReady = () => {
  if (audioSwitchReady) return
  audioSwitchReady = true
  scheduleTrackPreferenceApply()
}

const scheduleTrackPreferenceApply = () => {
  trackPreferencesReady = false
  if (trackPreferenceApplyTimer) clearTimeout(trackPreferenceApplyTimer)
  trackPreferenceApplyTimer = setTimeout(() => {
    applyPreferredTrackLanguages()
    // Until the audio preference has been applied, VHS's own track changes
    // must not be saved over it.
    trackPreferencesReady = audioSwitchReady
  }, 100)
}

const syncPlaybackLanguagesToAccount = () => {
  if (!process.client || !localStorage.getItem('user_id')) return
  if (trackPreferenceSaveTimer) clearTimeout(trackPreferenceSaveTimer)
  trackPreferenceSaveTimer = setTimeout(() => {
    void updateMyPlaybackLanguages(preferredAudioLanguage, preferredCaptionLanguage).catch(() => {})
  }, 350)
}

const persistSelectedAudioLanguage = () => {
  if (!player || applyingTrackPreferences || !trackPreferencesReady) return
  const tracks = player.audioTracks?.()
  if (!tracks?.length) return
  for (let i = 0; i < tracks.length; i++) {
    if (!tracks[i]?.enabled || tracks[i]?.kind === 'metadata') continue
    const language = trackLanguage(tracks[i])
    if (!language) return
    preferredAudioLanguage = language
    localStorage.setItem(AUDIO_LANGUAGE_STORAGE_KEY, language)
    syncPlaybackLanguagesToAccount()
    return
  }
}

const persistSelectedCaptionLanguage = () => {
  if (!player || applyingTrackPreferences || !trackPreferencesReady) return
  const tracks = player.textTracks?.()
  if (!tracks?.length) return
  for (let i = 0; i < tracks.length; i++) {
    if (!isCaptionTrack(tracks[i]) || tracks[i]?.mode !== 'showing') continue
    const language = trackLanguage(tracks[i])
    if (!language) return
    preferredCaptionLanguage = language
    localStorage.setItem(CAPTION_LANGUAGE_STORAGE_KEY, language)
    syncPlaybackLanguagesToAccount()
    return
  }
}

const loadSyncedPlaybackLanguages = async () => {
  if (!process.client || !localStorage.getItem('user_id')) return
  try {
    const account = await getMyAccount()
    preferredAudioLanguage = normalizeTrackLanguage(account.audio_language)
    preferredCaptionLanguage = normalizeTrackLanguage(account.caption_language)
    if (preferredAudioLanguage) localStorage.setItem(AUDIO_LANGUAGE_STORAGE_KEY, preferredAudioLanguage)
    else localStorage.removeItem(AUDIO_LANGUAGE_STORAGE_KEY)
    if (preferredCaptionLanguage) localStorage.setItem(CAPTION_LANGUAGE_STORAGE_KEY, preferredCaptionLanguage)
    else localStorage.removeItem(CAPTION_LANGUAGE_STORAGE_KEY)
    scheduleTrackPreferenceApply()
  } catch {
    // Local preferences remain available when account sync cannot be reached.
  }
}

// Styled (libass) subtitles; their on/off switch lives in the Audio &
// subtitles panel and the phone settings sheet.
const setupStyledSubtitles = () => {
  if (!player || styledSubtitles) return
  const refreshMenus = () => {
    if (audioButton?.isOpen?.()) audioButton.buildMenu?.()
    if (mobileSettingsButton?.menu?.classList?.contains('vjs-open')) mobileSettingsButton.buildMenu?.()
  }
  styledSubtitles = createStyledSubtitles({
    getPlayer: () => player,
    onAvailabilityChange: refreshMenus
  })
  player.on('loadedmetadata', () => styledSubtitles?.sync())
  const videoEl = player.tech?.({ IWillNotUseThisInPlugins: true })?.el?.()
  // Picture-in-picture can only show the native captions.
  videoEl?.addEventListener?.('enterpictureinpicture', () => styledSubtitles?.sync())
  videoEl?.addEventListener?.('leavepictureinpicture', () => styledSubtitles?.sync())
}

const createMobileSettingsButton = () => {
  const Button = videojs.getComponent('Button')

  class MobileSettingsButton extends Button {
    menu: HTMLElement | null = null
    pane: 'root' | 'quality' | 'audio' | 'captions' = 'root'

    constructor(playerRef: any, options: any) {
      super(playerRef, options)
      this.addClass('vjs-mobile-settings-button')
      this.controlText(t('video.player.settings'))

      setTimeout(() => {
        const el = this.el()
        if (el) {
          el.innerHTML = `<span class="vjs-icon-placeholder">&#9881;</span><span class="vjs-control-text">${t('video.player.settings')}</span><span class="vjs-hdr-badge" aria-hidden="true">${t('video.player.hdr')}</span>`
        }
      }, 0)
    }

    bindPress(el: Element, handler: (e: Event) => void) {
      const node = el as HTMLElement
      node.onclick = (e) => {
        e.preventDefault()
        e.stopPropagation()
        handler(e)
      }
    }

    addHeading(title: string) {
      if (!this.menu) return
      const heading = videojs.dom.createEl('div', {
        className: 'vjs-mobile-settings-heading',
        innerHTML: title
      })
      this.menu.appendChild(heading)
    }

    addItem(label: string, selected: boolean, handler: () => void, closeAfterSelect = true) {
      if (!this.menu) return
      const item = videojs.dom.createEl('button', {
        className: `vjs-mobile-settings-item${selected ? ' vjs-selected' : ''}`,
        type: 'button'
      }) as HTMLButtonElement
      item.textContent = label

      this.bindPress(item, () => {
        handler()
        this.buildMenu()
        if (closeAfterSelect) {
          this.menu?.classList.remove('vjs-open')
        }
      })

      this.menu.appendChild(item)
    }

    addBackItem() {
      if (!this.menu) return
      const item = videojs.dom.createEl('button', {
        className: 'vjs-mobile-settings-item vjs-mobile-settings-back',
        innerHTML: t('video.player.back'),
        type: 'button'
      }) as HTMLButtonElement

      this.bindPress(item, () => {
        this.pane = 'root'
        this.buildMenu()
      })

      this.menu.appendChild(item)
    }

    hasQualityItems() {
      const levels = this.player_?.qualityLevels?.()
      return hdrAvailable.value || hasVersionChoices.value || Boolean(levels && countUniqueQualityLevels(levels) > 1)
    }

    hasAudioItems() {
      const tracks = this.player_?.audioTracks?.()
      return Boolean(tracks && countSelectableAudioTracks(tracks) > 1)
    }

    getCaptionTracks() {
      const tracks = this.player_?.textTracks?.()
      const captionTracks: Array<{ track: any, index: number }> = []
      if (!tracks || typeof tracks.length !== 'number') return captionTracks

      for (let i = 0; i < tracks.length; i++) {
        if (isCaptionTrack(tracks[i])) {
          captionTracks.push({ track: tracks[i], index: i })
        }
      }
      return captionTracks
    }

    buildRootItems() {
      let count = 0

      if (this.hasQualityItems()) {
        this.buildQualityItems(false)
        count++
      }

      if (this.hasAudioItems()) {
        this.buildAudioItems(false)
        count++
      }

      if (this.getCaptionTracks().length > 0) {
        this.buildCaptionItems(false)
        count++
      }

      if (count === 0) {
        const empty = videojs.dom.createEl('div', {
          className: 'vjs-mobile-settings-empty',
          innerHTML: t('video.player.noSettings')
        })
        this.menu?.appendChild(empty)
      }
    }

    buildQualityItems(showBack = true) {
      const levels = this.player_?.qualityLevels?.()
      if (!levels || (countUniqueQualityLevels(levels) <= 1 && !hdrAvailable.value && !hasVersionChoices.value)) return false

      if (showBack) {
        this.addBackItem()
      }
      if (hasVersionChoices.value) {
        this.addHeading(t('video.player.version'))
        this.addItem(t('video.player.versionStandard'), !activeVersion.value, () => {
          setVersion('')
        })
        for (const version of versionChoices.value) {
          this.addItem(version.label, activeVersion.value === version.kind, () => {
            setVersion(version.kind)
          })
        }
      }
      this.addHeading(t('video.player.quality'))
      if (hdrAvailable.value) {
        this.addItem(t(hdrEnabled.value ? 'video.player.hdrOn' : 'video.player.hdrOff'), hdrEnabled.value, () => {
          setHDREnabled(!hdrEnabled.value)
        })
      }
      let enabledIndexes: number[] = []
      for (let i = 0; i < levels.length; i++) {
        if (levels[i]?.enabled) enabledIndexes.push(i)
      }
      const isAuto = enabledIndexes.length !== 1

      this.addItem(t('video.player.auto'), isAuto, () => {
        if (qualityButton) {
          qualityButton.manualSelectionIndex = null
        }
        adaptiveQualityLockApplied = false
        for (let i = 0; i < levels.length; i++) {
          levels[i].enabled = true
        }
        if (!props.lockAdaptiveQuality) qualityButton?.refreshQuality?.()
        qualityButton?.updateMenuSelection?.()
        scheduleAdaptiveQualityLock()
      })

      const seenLabels = new Set<string>()
      for (let i = 0; i < levels.length; i++) {
        const level = levels[i]
        const label = getQualityLevelLabel(level, i)
        if (seenLabels.has(label)) continue
        seenLabels.add(label)
        const selected = enabledIndexes.length === 1 && enabledIndexes[0] === i
        this.addItem(label, selected, () => {
          if (qualityButton) {
            qualityButton.manualSelectionIndex = i
          }
          adaptiveQualityLockApplied = true
          clearAdaptiveQualityLockTimer()
          for (let j = 0; j < levels.length; j++) {
            levels[j].enabled = j === i
          }
          if (!props.lockAdaptiveQuality) qualityButton?.refreshQuality?.()
          qualityButton?.updateMenuSelection?.()
        })
      }
      return true
    }

    buildAudioItems(showBack = true) {
      const tracks = this.player_?.audioTracks?.()
      if (!tracks || countSelectableAudioTracks(tracks) <= 1) return false

      if (showBack) {
        this.addBackItem()
      }
      this.addHeading(t('video.player.audio'))
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i]
        if (track?.kind === 'metadata') continue
        this.addItem(getAudioTrackLabel(track, i), Boolean(track?.enabled), () => {
          for (let j = 0; j < tracks.length; j++) {
            tracks[j].enabled = j === i
          }
          persistSelectedAudioLanguage()
          audioButton?.updateMenuSelection?.()
        })
      }
      return true
    }

    buildCaptionItems(showBack = true) {
      const captionTracks = this.getCaptionTracks()
      if (captionTracks.length === 0) return false

      if (showBack) {
        this.addBackItem()
      }
      this.addHeading(t('video.player.captions'))
      const captionsOff = !captionTracks.some(({ track }) => track?.mode === 'showing')
      this.addItem(t('video.player.off'), captionsOff, () => {
        captionTracks.forEach(({ track }) => {
          track.mode = 'disabled'
        })
      })

      captionTracks.forEach(({ track, index }) => {
        this.addItem(getTextTrackLabel(track, index), track?.mode === 'showing', () => {
          captionTracks.forEach(({ track: candidate }) => {
            candidate.mode = candidate === track ? 'showing' : 'disabled'
          })
          persistSelectedCaptionLanguage()
        })
      })
      if (styledSubtitles?.available()) {
        const styledOn = styledSubtitles.enabled()
        this.addItem(t(styledOn ? 'video.player.styledSubtitlesOn' : 'video.player.styledSubtitlesOff'), styledOn, () => {
          styledSubtitles?.setEnabled(!styledOn)
        }, false)
      }
      return true
    }

    buildMenu() {
      if (this.menu) {
        this.menu.innerHTML = ''
      } else {
        this.menu = videojs.dom.createEl('div', {
          className: 'vjs-mobile-settings-menu'
        }) as HTMLElement
      }
      const playerEl = this.player_?.el?.()
      if (playerEl && this.menu.parentElement !== playerEl) {
        playerEl.appendChild(this.menu)
      }

      if (this.pane === 'quality') {
        this.buildQualityItems()
      } else if (this.pane === 'audio') {
        this.buildAudioItems()
      } else if (this.pane === 'captions') {
        this.buildCaptionItems()
      } else {
        this.buildRootItems()
      }
    }

    handleClick() {
      this.pane = 'root'
      if (!this.menu || this.menu.children.length === 0) {
        this.buildMenu()
      }
      this.menu?.classList.toggle('vjs-open')
    }

    handleTap(event: Event) {
      if (event) {
        event.preventDefault()
        event.stopPropagation()
      }
      this.handleClick()
    }
  }

  videojs.registerComponent('MobileSettingsButton', MobileSettingsButton)
  return 'MobileSettingsButton'
}

// Progress bar interaction handlers
const handleProgressBarInteraction = (event: MouseEvent | TouchEvent) => {
  if (!player || duration.value === 0) return
  if (props.controlsLocked) {
    event.preventDefault()
    event.stopPropagation()
    return
  }

  isSeekingProgress.value = true
  isHoveringProgress.value = true

  const seekTime = getSeekTimeFromEvent(event)
  if (seekTime !== null) {
    currentTime.value = seekTime
    player.currentTime(seekTime)
  }

  // Add listeners for mouse/touch move and end
  const handleMove = (e: MouseEvent | TouchEvent) => {
    const newSeekTime = getSeekTimeFromEvent(e)
    if (newSeekTime !== null) {
      currentTime.value = newSeekTime
      player.currentTime(newSeekTime)
    }
  }

  const handleEnd = () => {
    isSeekingProgress.value = false
    isHoveringProgress.value = false
    document.removeEventListener('mousemove', handleMove as EventListener)
    document.removeEventListener('touchmove', handleMove as EventListener)
    document.removeEventListener('mouseup', handleEnd)
    document.removeEventListener('touchend', handleEnd)
  }

  document.addEventListener('mousemove', handleMove as EventListener)
  document.addEventListener('touchmove', handleMove as EventListener)
  document.addEventListener('mouseup', handleEnd)
  document.addEventListener('touchend', handleEnd)
}

const handleProgressBarHover = (event: MouseEvent | TouchEvent) => {
  if (duration.value === 0) return
  if (props.controlsLocked) return
  isHoveringProgress.value = true

  const seekTime = getSeekTimeFromEvent(event)
  if (seekTime !== null) {
    seekPreviewTime.value = seekTime
  }
}

const clearProgressBarHover = () => {
  if (isSeekingProgress.value) return
  isHoveringProgress.value = false
}

const isPlayerGestureIgnoredTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false
  return Boolean(target.closest([
    '.vjs-control-bar',
    '.vjs-menu',
    '.vjs-big-play-button',
    '.progress-bar-overlay',
    '.series-player-actions',
    'button',
    'input',
    'select',
    'textarea'
  ].join(',')))
}

const getGestureSide = (clientX: number): 'left' | 'right' | '' => {
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl || !Number.isFinite(clientX)) return ''
  const rect = playerEl.getBoundingClientRect()
  if (rect.width <= 0) return ''
  return clientX < rect.left + rect.width / 2 ? 'left' : 'right'
}

const skipFromGestureSide = (side: 'left' | 'right') => {
  const seconds = side === 'left' ? -10 : 10
  if (seekBy(seconds)) {
    showShortcutOverlay(side === 'left' ? '-10' : '+10', side)
  }
}

const handlePlayerDoubleClick = (event: MouseEvent) => {
  if (!player || props.controlsLocked || isPlayerGestureIgnoredTarget(event.target)) return
  const side = getGestureSide(event.clientX)
  if (!side) return
  event.preventDefault()
  event.stopPropagation()
  skipFromGestureSide(side)
}

const handlePlayerTouchEnd = (event: TouchEvent) => {
  if (!player || props.controlsLocked || isPlayerGestureIgnoredTarget(event.target)) return
  const touch = event.changedTouches?.[0]
  if (!touch) return

  const side = getGestureSide(touch.clientX)
  const now = Date.now()
  const deltaX = Math.abs(touch.clientX - lastTapX)
  const deltaY = Math.abs(touch.clientY - lastTapY)
  const isDoubleTap = side && side === lastTapSide && now - lastTapAt <= 320 && deltaX <= 44 && deltaY <= 44

  lastTapAt = now
  lastTapSide = side
  lastTapX = touch.clientX
  lastTapY = touch.clientY

  if (!isDoubleTap) return
  event.preventDefault()
  event.stopPropagation()
  skipFromGestureSide(side)
  lastTapAt = 0
  lastTapSide = ''
}

const attachPlayerGestureListeners = () => {
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl) return
  playerEl.addEventListener('dblclick', handlePlayerDoubleClick, true)
  playerEl.addEventListener('touchend', handlePlayerTouchEnd, { passive: false, capture: true })
}

const detachPlayerGestureListeners = () => {
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl) return
  playerEl.removeEventListener('dblclick', handlePlayerDoubleClick, true)
  playerEl.removeEventListener('touchend', handlePlayerTouchEnd, true)
}

const getSeekTimeFromEvent = (event: MouseEvent | TouchEvent): number | null => {
  const progressBar = progressBarOverlay.value || (event.currentTarget as HTMLElement | null)
  if (!progressBar) return null

  const rect = progressBar.getBoundingClientRect()
  const clientX = event instanceof TouchEvent ? event.touches[0]?.clientX : (event as MouseEvent).clientX

  if (clientX === undefined) return null

  const percentage = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  if (hasClipRange.value) {
    return clipDisplayStart.value + percentage * displayDuration.value
  }
  return percentage * duration.value
}

const attachProgressBarOverlay = () => {
  if (!player || !progressBarOverlay.value) return

  const playerEl = player.el?.() as HTMLElement | undefined
  if (!playerEl) return

  if (progressBarOverlay.value.parentElement !== playerEl) {
    playerEl.appendChild(progressBarOverlay.value)
  }
}

const attachContentRatingOverlay = () => {
  if (!player || !contentRatingOverlay.value) return
  const playerEl = player.el?.() as HTMLElement | undefined
  if (!playerEl || contentRatingOverlay.value.parentElement === playerEl) return
  playerEl.appendChild(contentRatingOverlay.value)
}

const attachSeriesActionsOverlay = () => {
  if (!player || !seriesActionsOverlay.value) return
  const playerEl = player.el?.() as HTMLElement | undefined
  if (!playerEl || seriesActionsOverlay.value.parentElement === playerEl) return
  playerEl.appendChild(seriesActionsOverlay.value)
}

const setPlaybackTime = (seconds: number) => {
  if (!player || !Number.isFinite(seconds)) return
  const nextTime = Math.max(0, seconds)
  lockedExpectedTime = nextTime
  void runProgrammaticPlayback(() => {
    player.currentTime(nextTime)
  })
}

const playFrom = async (seconds?: number) => {
  if (!player) return
  await runProgrammaticPlayback(async () => {
    if (typeof seconds === 'number' && Number.isFinite(seconds)) {
      lockedExpectedTime = Math.max(0, seconds)
      player.currentTime(lockedExpectedTime)
    } else {
      lockedExpectedTime = Number(player.currentTime?.() || currentTime.value || 0)
    }
    lockedExpectedPaused = false
    try {
      await player.play?.()
    } catch (err) {
      // Remote play can be blocked until the user interacts with the page.
    }
  })
}

const pauseAt = (seconds?: number) => {
  if (!player) return
  void runProgrammaticPlayback(() => {
    if (typeof seconds === 'number' && Number.isFinite(seconds)) {
      lockedExpectedTime = Math.max(0, seconds)
      player.currentTime(lockedExpectedTime)
    } else {
      lockedExpectedTime = Number(player.currentTime?.() || currentTime.value || 0)
    }
    lockedExpectedPaused = true
    player.pause?.()
  })
}

const getPlaybackState = () => ({
  currentTime: Number(player?.currentTime?.() || currentTime.value || 0),
  duration: Number(player?.duration?.() || duration.value || 0),
  paused: Boolean(player?.paused?.() ?? true),
})

defineExpose({
  setPlaybackTime,
  playFrom,
  pauseAt,
  getPlaybackState,
})

const attachMobilePiPOverlay = () => {
  if (!player || !mobilePiPOverlay.value) return
  const playerEl = player.el?.() as HTMLElement | undefined
  if (!playerEl || mobilePiPOverlay.value.parentElement === playerEl) return
  playerEl.appendChild(mobilePiPOverlay.value)
}

const updatePictureInPictureSupport = () => {
  if (props.disablePictureInPictureToggle) {
    isPictureInPictureSupported.value = false
    return
  }
  const video = videoElement.value as (HTMLVideoElement & { requestPictureInPicture?: () => Promise<any> }) | null
  const doc = typeof document !== 'undefined'
    ? document as Document & { pictureInPictureEnabled?: boolean }
    : null
  isPictureInPictureSupported.value = Boolean(
    player?.requestPictureInPicture ||
    (doc?.pictureInPictureEnabled && video?.requestPictureInPicture)
  )
}

const togglePictureInPicture = async () => {
  if (props.disablePictureInPictureToggle) return
  const video = videoElement.value as (HTMLVideoElement & { requestPictureInPicture?: () => Promise<any> }) | null
  if (!video) return
  const doc = document as Document & {
    pictureInPictureEnabled?: boolean
    pictureInPictureElement?: Element | null
    exitPictureInPicture?: () => Promise<void>
  }

  try {
    if (doc.pictureInPictureElement) {
      await doc.exitPictureInPicture?.()
      return
    }
    if (player?.requestPictureInPicture) {
      await player.requestPictureInPicture()
      return
    }
    if (doc.pictureInPictureEnabled && video.requestPictureInPicture) {
      await video.requestPictureInPicture()
    }
  } catch (err) {
    console.warn('Picture-in-picture failed:', err)
  }
}

const applyInitialStartTime = () => {
  if (!player || hasAppliedInitialStartTime) return
  const clipStartTime = Number(props.clipStartSeconds || 0)
  const clipEndTime = Number(props.clipEndSeconds || 0)
  const hasClipRange = Number.isFinite(clipStartTime) && Number.isFinite(clipEndTime) && clipEndTime > clipStartTime
  const startTime = hasClipRange ? clipStartTime : Number(props.startTimeSeconds || 0)
  const playerDuration = Number(player.duration?.() || duration.value || 0)
  if (!Number.isFinite(startTime) || (!hasClipRange && !props.exactStartTime && startTime <= 5)) {
    return
  }
  if (!Number.isFinite(playerDuration) || playerDuration <= 0) return
  if (!props.exactStartTime && playerDuration > 0 && startTime / playerDuration >= 0.9) {
    hasAppliedInitialStartTime = true
    return
  }
  const targetStart = hasClipRange || props.exactStartTime ? Math.max(0, startTime) : Math.max(0, startTime - 2)
  player.currentTime(targetStart)
  currentTime.value = targetStart
  hasAppliedInitialStartTime = true
}

const enforceClipPlaybackBounds = () => {
  if (!player) return
  const start = Number(props.clipStartSeconds || 0)
  const end = Number(props.clipEndSeconds || 0)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return
  const current = Number(player.currentTime?.() || 0)
  if (!Number.isFinite(current)) return
  if (current < start - 0.35) {
    player.currentTime(Math.max(0, start))
    currentTime.value = Math.max(0, start)
    return
  }
  if (current >= end) {
    player.pause?.()
    player.currentTime(Math.max(0, start))
    currentTime.value = Math.max(0, start)
  }
}

const emitWatchProgress = (force = false) => {
  if (!player || props.standby) return
  const now = Date.now()
  const interval = Math.max(0, Number(props.progressEmitIntervalMs ?? 5000))
  if (!force && interval > 0 && now - lastProgressEmitAt < interval) return
  const playerDuration = Number(player.duration?.() || duration.value || 0)
  const playerCurrentTime = Number(player.currentTime?.() || currentTime.value || 0)
  if (!Number.isFinite(playerDuration) || playerDuration <= 0 || !Number.isFinite(playerCurrentTime)) return
  lastProgressEmitAt = now
  emit('progress', {
    currentTime: Math.max(0, playerCurrentTime),
    duration: Math.max(0, playerDuration)
  })
}

const syncControlsLockedClass = () => {
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl) return
  playerEl.classList.toggle('giltube-controls-locked', props.controlsLocked)
}

const captureLockedExpectedState = () => {
  if (!player) return
  lockedExpectedTime = Number(player.currentTime?.() || currentTime.value || 0)
  lockedExpectedPaused = Boolean(player.paused?.() ?? true)
}

const runProgrammaticPlayback = async (operation: () => void | Promise<void>) => {
  applyingProgrammaticPlayback = true
  try {
    await operation()
  } finally {
    window.setTimeout(() => {
      applyingProgrammaticPlayback = false
    }, 0)
  }
}

const restoreLockedPlayback = async () => {
  if (!props.controlsLocked || !player || applyingProgrammaticPlayback) return

  restoringLockedPlayback = true
  try {
    await runProgrammaticPlayback(async () => {
      const playerTime = Number(player.currentTime?.() || 0)
      if (Number.isFinite(lockedExpectedTime) && Math.abs(playerTime - lockedExpectedTime) > 0.35) {
        player.currentTime(Math.max(0, lockedExpectedTime))
      }

      if (lockedExpectedPaused) {
        player.pause?.()
        return
      }

      try {
        await player.play?.()
      } catch (err) {
        // Browsers can block programmatic play until user interaction.
      }
    })
  } finally {
    window.setTimeout(() => {
      restoringLockedPlayback = false
    }, 0)
  }
}

// ---- Buffer rescue ------------------------------------------------------------
// bufferBasedABR turns off VHS's own early-abort, so a slow high-quality segment
// can drain the buffer into a stall before ABR reacts (it only re-evaluates once a
// download finishes). Watch the in-flight segment instead: if it won't land before
// the buffer runs low, abandon it and fetch the same part of the video one rung
// lower. If that rung can't keep up either, keep stepping down to the lowest.
const RESCUE_TICK_MS = 250
const RESCUE_SAFE_RUNWAY_SECONDS = 20 // plenty buffered: never intervene
const RESCUE_MARGIN_SECONDS = 4 // want each download to land with this much buffer left
const RESCUE_OBSERVE_MS = 1000 // let a new request's throughput estimate settle first
const RESCUE_COOLDOWN_MS = 1500
const RESCUE_EXCLUDE_MS = 30000 // keep abandoned rungs out of ABR for a while
const RESCUE_MIN_SAVING_SECONDS = 1 // only switch if the lower rung lands this much sooner
const BANDWIDTH_VARIANCE = 1.2 // matches VHS's selector headroom

// Opportunistic upgrades: with a healthy buffer, step up to a higher rung even
// if measured bandwidth can't sustain it, spending buffer on better quality.
// VHS (bufferBasedABR) won't switch down while the buffer is above its high
// water line, so the upgrade holds until then and VHS steps back down smoothly.
const UPGRADE_MIN_BUFFER_SECONDS = 40
const UPGRADE_MIN_HD_SECONDS = 20 // only upgrade if we can play this long before hitting the floor
const UPGRADE_INTERVAL_MS = 15000
const UPGRADE_AFTER_RESCUE_MS = 10000

type InFlightSegment = { segment: any, startedAt: number, stats: any }
let rescueTimer: ReturnType<typeof setInterval> | null = null
let rescueCount = 0
let upgradeCount = 0
let lastRescueAt = 0
let lastUpgradeAt = 0
let inFlightSegment: InFlightSegment | null = null

// VHS feeds live request stats (bytes, measured bandwidth) to this hook on every
// progress event; record them for the in-flight segment.
const patchSegmentLoaderProgress = (loader: any) => {
  if (!loader || loader.__giltubeProgressPatched || typeof loader.earlyAbortWhenNeeded_ !== 'function') return
  const original = loader.earlyAbortWhenNeeded_
  loader.earlyAbortWhenNeeded_ = function (stats: any) {
    if (inFlightSegment && inFlightSegment.segment === this.pendingSegment_) inFlightSegment.stats = stats
    return original.call(this, stats)
  }
  loader.__giltubeProgressPatched = true
}

const getForwardBuffer = () => {
  const now = Number(player?.currentTime?.() || 0)
  const buffered = player?.buffered?.()
  for (let i = 0; i < (buffered?.length || 0); i++) {
    if (buffered.start(i) <= now + 0.1 && buffered.end(i) > now) return { ahead: buffered.end(i) - now, end: buffered.end(i) }
  }
  return { ahead: 0, end: now }
}

// The pending segment can hold a stale copy of its playlist; resolve the live entry.
const resolveMainPlaylist = (controller: any, playlist: any) => {
  const playlists = controller.main?.()?.playlists || []
  return playlists.find((candidate: any) => candidate === playlist)
    || playlists.find((candidate: any) => candidate.id === playlist?.id || candidate.uri === playlist?.uri)
    || playlist
}

const nextLowerRung = (controller: any, from: any) => {
  const now = Date.now()
  const fromBandwidth = Number(from?.attributes?.BANDWIDTH || 0)
  return (controller.main?.()?.playlists || [])
    .filter((playlist: any) => {
      const bandwidth = Number(playlist?.attributes?.BANDWIDTH || 0)
      return !playlist.disabled && !(playlist.excludeUntil > now) && bandwidth > 0 && bandwidth < fromBandwidth
    })
    .sort((a: any, b: any) => Number(b.attributes.BANDWIDTH) - Number(a.attributes.BANDWIDTH))[0] || null
}

const rescueStepDown = (controller: any, from: any, next: any) => {
  // Temporary exclusion set directly: excludePlaylist() would count this as a
  // playlist error and, past maxPlaylistRetries, ban the rung for the session.
  from.excludeUntil = Date.now() + RESCUE_EXCLUDE_MS
  // Align ABR's estimate with the rung we're moving to so it doesn't bounce.
  controller.mainSegmentLoader_.bandwidth = Number(next.attributes.BANDWIDTH) * BANDWIDTH_VARIANCE + 1
  // Same sequence VHS uses for its own early-abort: drop only the in-flight
  // request (buffered media is kept) and continue from the new rung.
  controller.delegateLoaders_('main', ['abort', 'pause'])
  controller.switchMedia_(next, 'giltube-rescue')
  rescueCount += 1
  lastRescueAt = performance.now()
  inFlightSegment = null
  return true
}

// Highest rung worth fetching for the current player size (same idea as VHS's
// limitRenditionByPlayerDimensions: the first rung that covers the player).
const renditionCapForPlayer = (playlists: any[]) => {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  const width = Number(player?.currentWidth?.() || 0) * dpr
  const height = Number(player?.currentHeight?.() || 0) * dpr
  const sorted = [...playlists].sort((a, b) => Number(a.attributes.BANDWIDTH) - Number(b.attributes.BANDWIDTH))
  return sorted.find((playlist) => {
    const resolution = playlist.attributes?.RESOLUTION
    return resolution && resolution.width >= width && resolution.height >= height
  }) || sorted[sorted.length - 1] || null
}

const upgradeTick = (controller: any, forwardBuffer: number) => {
  const now = performance.now()
  if (forwardBuffer < UPGRADE_MIN_BUFFER_SECONDS) return
  if (now - lastUpgradeAt < UPGRADE_INTERVAL_MS || now - lastRescueAt < UPGRADE_AFTER_RESCUE_MS) return
  const current = resolveMainPlaylist(controller, controller.media?.())
  if (!current?.endList) return // VOD only; live has no buffer to spend
  const currentBandwidth = Number(current?.attributes?.BANDWIDTH || 0)
  const nowMs = Date.now()
  const usable = (controller.main?.()?.playlists || []).filter((playlist: any) =>
    !playlist.disabled && !(playlist.excludeUntil > nowMs) && Number(playlist.attributes?.BANDWIDTH) > 0)
  const cap = renditionCapForPlayer(usable)
  if (!cap || !currentBandwidth || Number(cap.attributes.BANDWIDTH) <= currentBandwidth) return
  // Climb one rung at a time: if the next rung up was recently abandoned by a
  // rescue, wait for it rather than skipping past it.
  const next = (controller.main?.()?.playlists || [])
    .filter((playlist: any) => !playlist.disabled && Number(playlist.attributes?.BANDWIDTH) > currentBandwidth)
    .sort((a: any, b: any) => Number(a.attributes.BANDWIDTH) - Number(b.attributes.BANDWIDTH))[0]
  if (!next || next.excludeUntil > nowMs || Number(next.attributes.BANDWIDTH) > Number(cap.attributes.BANDWIDTH)) return

  // Buffer budget: at the measured throughput, how fast would the next rung drain
  // the buffer, and would it last long enough above VHS's downswitch floor?
  const throughput = Number(getVhsHandler()?.systemBandwidth || controller.mainSegmentLoader_?.bandwidth || 0)
  if (!throughput) return
  const floor = Number(controller.bufferHighWaterLine?.() || 30)
  const drainPerSecond = Math.max(0, Number(next.attributes.BANDWIDTH) / throughput - 1)
  const secondsAtNextRung = drainPerSecond > 0 ? (forwardBuffer - floor) / drainPerSecond : Infinity
  if (secondsAtNextRung < UPGRADE_MIN_HD_SECONDS) return

  // Plain media switch: keeps everything buffered and loads the next segments
  // from the higher rung.
  controller.switchMedia_(next, 'giltube-upgrade')
  upgradeCount += 1
  lastUpgradeAt = now
}

const rescueTick = () => {
  // Seeking isn't excluded: waiting for data after a seek is exactly a rebuffer,
  // and VHS aborts the old request on seek so the new one is observed fresh.
  if (!player || player.paused?.() || player.ended?.()) return
  if (props.lockAdaptiveQuality || (qualityButton?.manualSelectionIndex ?? null) !== null) return
  const controller = getVhsPlaylistController()
  const loader = controller?.mainSegmentLoader_
  if (!loader) return
  patchSegmentLoaderProgress(loader)

  if (!player.seeking?.()) upgradeTick(controller, getForwardBuffer().ahead / Math.max(0.1, Number(player.playbackRate?.() || 1)))

  const pending = loader.pendingSegment_
  if (!pending) {
    inFlightSegment = null
    return
  }
  const now = performance.now()
  if (!inFlightSegment || inFlightSegment.segment !== pending) {
    inFlightSegment = { segment: pending, startedAt: now, stats: null }
    return
  }

  const rate = Math.max(0.1, Number(player.playbackRate?.() || 1))
  const { ahead, end } = getForwardBuffer()
  const runway = ahead / rate
  const total = Number(player.duration?.() || 0)
  if (runway >= RESCUE_SAFE_RUNWAY_SECONDS || (Number.isFinite(total) && total > 0 && end >= total - 0.5)) return
  if (now - inFlightSegment.startedAt < RESCUE_OBSERVE_MS || now - lastRescueAt < RESCUE_COOLDOWN_MS) return

  const playlist = resolveMainPlaylist(controller, pending.playlist || controller.media?.())
  const bitrate = Number(playlist?.attributes?.BANDWIDTH || 0)
  const segmentSeconds = Number(pending.duration || 0)
  if (!bitrate || !segmentSeconds) return

  const stats = inFlightSegment.stats
  const deadline = runway - RESCUE_MARGIN_SECONDS
  const next = nextLowerRung(controller, playlist)
  if (!next) return

  if (stats?.bytesReceived > 0 && stats?.bandwidth > 0 && Date.now() - (stats.firstBytesReceivedAt || Date.now()) >= RESCUE_OBSERVE_MS) {
    const secondsToFinish = Math.max(0, segmentSeconds * bitrate - stats.bytesReceived * 8) / stats.bandwidth
    if (secondsToFinish <= deadline) return
    // Restarting the segment on the lower rung throws away what's downloaded, so
    // only switch when that still lands meaningfully sooner.
    const lowerSeconds = (segmentSeconds * Number(next.attributes.BANDWIDTH)) / stats.bandwidth
    if (secondsToFinish - lowerSeconds < RESCUE_MIN_SAVING_SECONDS) return
  } else {
    // No usable throughput yet: only act once waiting has already eaten the margin.
    const waited = (now - inFlightSegment.startedAt) / 1000
    if (waited < Math.max(2, deadline)) return
  }
  rescueStepDown(controller, playlist, next)
}

const startBufferRescue = () => {
  if (!rescueTimer) rescueTimer = setInterval(rescueTick, RESCUE_TICK_MS)
}

const stopBufferRescue = () => {
  if (rescueTimer) clearInterval(rescueTimer)
  rescueTimer = null
}

// ---- Right-click menu + "Stats" panel ---------------------------------------

type StatsRow = { key: string, value: string, meter?: number }

const playerMenusOverlay = ref<HTMLElement | null>(null)
const contextMenuEl = ref<HTMLElement | null>(null)
const contextMenuOpen = ref(false)
const contextMenuPosition = ref({ x: 0, y: 0 })
const statsOpen = ref(false)
const statsRows = ref<StatsRow[]>([])
let statsTimer: ReturnType<typeof setInterval> | null = null
let stallCount = 0
let hasStartedPlayback = false

// Only count buffering that interrupts playback, not the initial load or seeks.
const countStall = () => {
  if (hasStartedPlayback && !player?.seeking?.()) stallCount += 1
}

const attachPlayerMenusOverlay = () => {
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl || !playerMenusOverlay.value || playerMenusOverlay.value.parentElement === playerEl) return
  playerEl.appendChild(playerMenusOverlay.value)
}

const handleOutsidePointerDown = (event: PointerEvent) => {
  if (contextMenuEl.value?.contains(event.target as Node)) return
  closeContextMenu()
}

const closeContextMenu = () => {
  if (!contextMenuOpen.value) return
  contextMenuOpen.value = false
  document.removeEventListener('pointerdown', handleOutsidePointerDown, true)
  document.removeEventListener('keydown', handleContextMenuKeydown, true)
  window.removeEventListener('blur', closeContextMenu)
  window.removeEventListener('resize', closeContextMenu)
  window.removeEventListener('scroll', closeContextMenu, true)
}

const handleContextMenuKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  event.stopPropagation()
  closeContextMenu()
}

const handlePlayerContextMenu = (event: MouseEvent) => {
  // A second right-click while our menu is open falls through to the browser menu.
  if (contextMenuOpen.value) {
    closeContextMenu()
    return
  }
  const playerEl = player?.el?.() as HTMLElement | undefined
  if (!playerEl) return
  event.preventDefault()
  const rect = playerEl.getBoundingClientRect()
  const menuWidth = 200
  const menuHeight = 48
  contextMenuPosition.value = {
    x: Math.max(8, Math.min(event.clientX - rect.left, rect.width - menuWidth - 8)),
    y: Math.max(8, Math.min(event.clientY - rect.top, rect.height - menuHeight - 8)),
  }
  contextMenuOpen.value = true
  // Defer so the pointerdown that opened the menu doesn't immediately close it.
  setTimeout(() => {
    if (!contextMenuOpen.value) return
    document.addEventListener('pointerdown', handleOutsidePointerDown, true)
    document.addEventListener('keydown', handleContextMenuKeydown, true)
    window.addEventListener('blur', closeContextMenu)
    window.addEventListener('resize', closeContextMenu)
    window.addEventListener('scroll', closeContextMenu, true)
  }, 0)
  nextTick(() => contextMenuEl.value?.querySelector('button')?.focus())
}

const formatBitrate = (bitsPerSecond: number) => {
  if (!Number.isFinite(bitsPerSecond) || bitsPerSecond <= 0) return '—'
  if (bitsPerSecond >= 1e6) return `${(bitsPerSecond / 1e6).toFixed(2)} Mbps`
  return `${Math.round(bitsPerSecond / 1e3)} Kbps`
}

const formatBytes = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** exponent).toFixed(exponent ? 1 : 0)} ${units[exponent]}`
}

const formatResolution = (resolution: any, fps?: number) => {
  if (!resolution?.width || !resolution?.height) return '—'
  const rate = Number(fps)
  return `${resolution.width}x${resolution.height}${Number.isFinite(rate) && rate > 0 ? `@${Math.round(rate)}` : ''}`
}

const collectStats = (): StatsRow[] => {
  if (!player) return []
  const tech = player.tech?.({ IWillNotUseThisInPlugins: true })
  const videoEl = tech?.el?.() as HTMLVideoElement | undefined
  const vhs = tech?.vhs
  const controller = vhs?.playlistController_
  const media = vhs?.playlists?.media?.()
  const attributes = media?.attributes || {}
  const src = String(player.currentSrc?.() || props.src || '')
  const videoId = src.match(/\/videos\/([^/]+)\//)?.[1] || '—'

  const playback = videoEl?.getVideoPlaybackQuality?.()
  const droppedFrames = playback?.droppedVideoFrames ?? 0
  const totalFrames = playback?.totalVideoFrames ?? 0
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1

  const now = Number(player.currentTime?.() || 0)
  const buffered = player.buffered?.()
  let bufferAhead = 0
  for (let i = 0; i < (buffered?.length || 0); i++) {
    if (buffered.start(i) <= now + 0.1 && buffered.end(i) > now) bufferAhead = buffered.end(i) - now
  }
  const bufferGoal = Number(controller?.goalBufferLength?.() || 30)

  let optimal = '—'
  try {
    optimal = formatResolution(controller?.selectPlaylist?.()?.attributes?.RESOLUTION)
  } catch {
    // Selector can throw while the main playlist is still loading.
  }

  const audioTracks = player.audioTracks?.()
  let audio = '—'
  for (let i = 0; i < (audioTracks?.length || 0); i++) {
    if (audioTracks[i]?.enabled) audio = [audioTracks[i].label, audioTracks[i].language].filter(Boolean).join(' · ') || '—'
  }

  const rows: StatsRow[] = [
    { key: 'videoId', value: videoId },
    { key: 'viewport', value: `${Math.round(player.currentWidth?.() || 0)}x${Math.round(player.currentHeight?.() || 0)}${dpr !== 1 ? ` @${dpr}x` : ''}` },
    { key: 'frames', value: t('video.player.stats.framesValue', { dropped: droppedFrames, total: totalFrames }) },
    {
      key: 'resolution',
      value: `${formatResolution({ width: videoEl?.videoWidth, height: videoEl?.videoHeight }, attributes['FRAME-RATE'])} / ${optimal}`,
    },
    {
      key: 'qualityMode',
      value: qualityButton?.manualSelectionIndex !== null && qualityButton?.manualSelectionIndex !== undefined
        ? t('video.player.stats.manual')
        : t('video.player.auto'),
    },
    { key: 'bitrate', value: formatBitrate(Number(attributes.BANDWIDTH || 0)) },
    { key: 'codecs', value: attributes.CODECS || [controller?.sourceUpdater_?.codecs?.video, controller?.sourceUpdater_?.codecs?.audio].filter(Boolean).join(', ') || '—' },
    { key: 'audio', value: audio },
    { key: 'volume', value: player.muted?.() ? t('video.player.stats.muted') : `${Math.round(Number(player.volume?.() || 0) * 100)}%` },
    { key: 'connection', value: formatBitrate(Number(vhs?.systemBandwidth || 0)) },
    { key: 'network', value: t('video.player.stats.networkValue', { bytes: formatBytes(Number(vhs?.stats?.mediaBytesTransferred || 0)), requests: Number(vhs?.stats?.mediaRequests || 0) }) },
    { key: 'buffer', value: `${bufferAhead.toFixed(2)} s`, meter: Math.min(1, bufferAhead / Math.max(1, bufferGoal)) },
    { key: 'stalls', value: String(stallCount) },
    { key: 'rescues', value: String(rescueCount) },
    { key: 'upgrades', value: String(upgradeCount) },
    { key: 'speed', value: `${Number(player.playbackRate?.() || 1)}x` },
  ]
  if (isLive.value) {
    const liveEdge = Number(player.liveTracker?.liveCurrentTime?.() || 0)
    rows.push({ key: 'latency', value: liveEdge > 0 ? `${Math.max(0, liveEdge - now).toFixed(1)} s` : '—' })
  }
  rows.push({ key: 'stream', value: vhs ? 'HLS · VHS' : (src.includes('.m3u8') ? t('video.player.stats.nativeHls') : '—') })
  return rows
}

const refreshStats = () => {
  statsRows.value = collectStats()
}

const openStatsPanel = () => {
  statsOpen.value = true
  refreshStats()
  if (!statsTimer) statsTimer = setInterval(refreshStats, 500)
}

const closeStatsPanel = () => {
  statsOpen.value = false
  if (statsTimer) {
    clearInterval(statsTimer)
    statsTimer = null
  }
}

const toggleStatsPanel = () => {
  closeContextMenu()
  if (statsOpen.value) closeStatsPanel()
  else openStatsPanel()
}

// VHS force-switches rendition the instant the player enters fullscreen
// (fastQualityChange_ flushes the whole buffer), which freezes playback while
// the new quality loads. Instead keep playing the current quality and let the
// regular ABR check pick the best rendition for the new size and bandwidth; it
// only steps up when the buffer allows and appends after what's buffered.
const FULLSCREEN_EVENTS = ['fullscreenchange', 'webkitfullscreenchange']
let inFullscreenTransition = false
let fullscreenAbrTimer: ReturnType<typeof setTimeout> | null = null

const getVhsHandler = () => player?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs || null
const getVhsPlaylistController = () => getVhsHandler()?.playlistController_ || null

// Capture phase runs before VHS's own document listener for the same event.
const markFullscreenTransition = () => {
  inFullscreenTransition = true
  setTimeout(() => {
    inFullscreenTransition = false
  }, 0)
  if (fullscreenAbrTimer) clearTimeout(fullscreenAbrTimer)
  // Re-evaluate once the player has settled at its new size.
  fullscreenAbrTimer = setTimeout(() => {
    fullscreenAbrTimer = null
    getVhsPlaylistController()?.checkABR_?.('fullscreen')
  }, 400)
}

const patchVhsFullscreenSwitch = () => {
  const controller = getVhsPlaylistController()
  if (!controller || controller.__giltubeFullscreenPatched || typeof controller.fastQualityChange_ !== 'function') return
  const fastQualityChange = controller.fastQualityChange_
  controller.fastQualityChange_ = (...args: any[]) => {
    if (inFullscreenTransition) return
    return fastQualityChange(...args)
  }
  controller.__giltubeFullscreenPatched = true
}

const clearAdaptiveQualityLockTimer = () => {
  if (!adaptiveQualityLockTimer) return
  window.clearTimeout(adaptiveQualityLockTimer)
  adaptiveQualityLockTimer = null
}

const scheduleAdaptiveQualityLock = () => {
  if (!props.lockAdaptiveQuality || adaptiveQualityLockApplied || adaptiveQualityLockTimer || !player) return
  adaptiveQualityLockTimer = window.setTimeout(() => {
    adaptiveQualityLockTimer = null
    const levels = player?.qualityLevels?.()
    if (!levels || levels.length < 2 || qualityButton?.manualSelectionIndex !== null) return
    let selectedIndex = Number(levels.selectedIndex)
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= levels.length) {
      const mediaHeight = Number(player?.tech?.(true)?.vhs?.playlists?.media?.()?.attributes?.RESOLUTION?.height || 0)
      selectedIndex = -1
      for (let index = 0; index < levels.length; index++) {
        if (Number(levels[index]?.height || 0) === mediaHeight) {
          selectedIndex = index
          break
        }
      }
    }
    if (selectedIndex < 0 || selectedIndex >= levels.length) return
    adaptiveQualityLockApplied = true
    qualityButton.manualSelectionIndex = selectedIndex
    for (let index = 0; index < levels.length; index++) {
      levels[index].enabled = index === selectedIndex
    }
    qualityButton.updateMenuSelection?.()
    mobileSettingsButton?.buildMenu?.()
  }, 6000)
}

// Create quality button component
const createQualityButton = (player: any) => {
  const Button = videojs.getComponent('Button')

  class QualityButton extends Button {
    menu: any = null
    qualityLevels: any = null
    lastPressAt = 0
    manualSelectionIndex: number | null = null

    constructor(playerRef: any, options: any) {
      super(playerRef, options)
      this.addClass('vjs-quality-button')
      this.qualityLevels = playerRef.qualityLevels()

      // Set button content after it's created
      setTimeout(() => {
        const el = this.el()
        if (el) {
          el.innerHTML = `<span class="vjs-icon-placeholder">⚙</span><span class="vjs-control-text">${t('video.player.quality')}</span><span class="vjs-hdr-badge" aria-hidden="true">${t('video.player.hdr')}</span>`
        }
      }, 0)

      // Listen for quality levels being added
      if (this.qualityLevels) {
        this.qualityLevels.on('addqualitylevel', () => {
          this.buildMenu()
          scheduleAdaptiveQualityLock()
        })
        this.qualityLevels.on('removequalitylevel', () => {
          this.buildMenu()
        })
        this.qualityLevels.on('change', () => {
          this.updateMenuSelection()
          scheduleAdaptiveQualityLock()
        })
      }
    }

    bindPress(el: Element, handler: (e: Event) => void) {
      const node = el as HTMLElement
      node.onclick = (e) => {
        e.preventDefault()
        e.stopPropagation()
        handler(e)
      }
    }



    refreshQuality() {
      const player = this.player_
      if (!player) return

      const isPlaying = !player.paused()
      const currentTime = player.currentTime()

      // Pause, seek to current time, then resume
      player.pause()
      player.currentTime(currentTime)

      if (isPlaying) {
        // Resume after a brief delay to allow HLS to reload segments
        setTimeout(() => {
          player.play()
        }, 100)
      }
    }

    buildMenu() {
      if (!this.qualityLevels || this.qualityLevels.length === 0) return

      // Clear existing menu
      if (this.menu) {
        this.menu.innerHTML = ''
      } else {
        this.menu = videojs.dom.createEl('div', {
          className: 'vjs-quality-menu'
        })
        this.el().appendChild(this.menu)
      }

      // ===== AUTO OPTION =====
      const autoItem = videojs.dom.createEl('button', {
        className: 'vjs-quality-menu-item',
        innerHTML: t('video.player.auto'),
        type: 'button'
      }) as HTMLButtonElement

      this.bindPress(autoItem, () => {
        this.manualSelectionIndex = null
        adaptiveQualityLockApplied = false
        for (let j = 0; j < this.qualityLevels.length; j++) {
          this.qualityLevels[j].enabled = true
        }
        this.updateMenuSelection()
        if (!props.lockAdaptiveQuality) this.refreshQuality()
        scheduleAdaptiveQualityLock()
        this.toggleMenu()
      })

      this.menu.appendChild(autoItem)

      // ===== SEPARATOR =====
      const separator = videojs.dom.createEl('div', {
        className: 'vjs-quality-menu-separator'
      })
      this.menu.appendChild(separator)

      // ===== QUALITY LEVELS =====
      for (let i = 0; i < this.qualityLevels.length; i++) {
        const level = this.qualityLevels[i]
        const label = getQualityLevelLabel(level, i)

        const item = videojs.dom.createEl('button', {
          className: 'vjs-quality-menu-item',
          type: 'button'
        }) as HTMLButtonElement
        item.textContent = label

        // 🔥 attach real index
        item.dataset.levelIndex = i.toString()

        this.bindPress(item, () => {
          const selectedIndex = parseInt(item.dataset.levelIndex!)
          this.manualSelectionIndex = selectedIndex
          adaptiveQualityLockApplied = true
          clearAdaptiveQualityLockTimer()

          for (let j = 0; j < this.qualityLevels.length; j++) {
            this.qualityLevels[j].enabled = j === selectedIndex
          }

          this.updateMenuSelection()
          if (!props.lockAdaptiveQuality) this.refreshQuality()
          this.toggleMenu()
        })

        this.menu.appendChild(item)
      }

      if (hdrAvailable.value) {
        this.menu.appendChild(videojs.dom.createEl('div', { className: 'vjs-quality-menu-separator' }))
        const hdrItem = videojs.dom.createEl('button', {
          className: `vjs-quality-menu-item vjs-quality-hdr-toggle${hdrEnabled.value ? ' vjs-hdr-on' : ''}`,
          type: 'button'
        }) as HTMLButtonElement
        hdrItem.textContent = t(hdrEnabled.value ? 'video.player.hdrOn' : 'video.player.hdrOff')
        this.bindPress(hdrItem, () => {
          this.toggleMenu()
          setHDREnabled(!hdrEnabled.value)
        })
        this.menu.appendChild(hdrItem)
      }

      if (hasVersionChoices.value) {
        this.menu.appendChild(videojs.dom.createEl('div', { className: 'vjs-quality-menu-separator' }))
        const choices = [{ kind: '', label: t('video.player.versionStandard') }, ...versionChoices.value]
        for (const version of choices) {
          const active = activeVersion.value === version.kind
          const versionItem = videojs.dom.createEl('button', {
            className: `vjs-quality-menu-item vjs-quality-version-item${active ? ' vjs-version-on' : ''}`,
            type: 'button'
          }) as HTMLButtonElement
          versionItem.textContent = version.label
          versionItem.setAttribute('aria-pressed', active ? 'true' : 'false')
          this.bindPress(versionItem, () => {
            this.toggleMenu()
            setVersion(version.kind)
          })
          this.menu.appendChild(versionItem)
        }
      }

      this.updateMenuSelection()
    }


    updateMenuSelection() {
      if (!this.menu) return

      const items = this.menu.querySelectorAll('.vjs-quality-menu-item')

      // Check if AUTO (all enabled)
      let enabledIndexes: number[] = []

      for (let i = 0; i < this.qualityLevels.length; i++) {
        if (this.qualityLevels[i].enabled) {
          enabledIndexes.push(i)
        }
      }

      const manualIndex = this.manualSelectionIndex
      const hasSingleExplicitSelection =
        manualIndex !== null &&
        enabledIndexes.length === 1 &&
        enabledIndexes[0] === manualIndex
      const isAuto = !hasSingleExplicitSelection

      if (!isAuto && manualIndex !== null && enabledIndexes[0] !== manualIndex) {
        this.manualSelectionIndex = null
      }

      items.forEach((item: any) => {
        const levelIndex = item.dataset.levelIndex

        // AUTO button
        if (levelIndex === undefined) {
          item.classList.toggle('vjs-selected', isAuto)
          return
        }

        const i = parseInt(levelIndex)

        // ✅ Only highlight if:
        // - not auto
        // - AND it's the only enabled one
        item.classList.toggle(
          'vjs-selected',
          !isAuto && manualIndex !== null && i === manualIndex
        )
      })
    }




    handleClick() {
      if (!this.qualityLevels || this.qualityLevels.length === 0) {
        console.log('No quality levels available yet')
        return
      }

      // Build menu on first click
      if (!this.menu || this.menu.children.length === 0) {
        this.buildMenu()
      }

      this.toggleMenu()
    }

    handleTap(event: Event) {
      if (event) {
        event.preventDefault()
        event.stopPropagation()
      }

      this.handleClick()
    }

    toggleMenu() {
      if (this.menu) {
        this.menu.classList.toggle('vjs-open')
      }
    }
  }

  videojs.registerComponent('QualityButton', QualityButton)
  return 'QualityButton'
}

onMounted(async () => {
  await nextTick()
  void loadSyncedPlaybackLanguages()
  startMobileControlsWatcher()

  if (videoElement.value) {
    // Register quality button before creating player
    createQualityButton(null)
    createAudioButton()
    createMobileSettingsButton()
    createNextEpisodeButton()

    player = videojs(videoElement.value, {
      controls: true,
      autoplay: props.autoplay && !props.standby,
      preload: 'auto',
      inactivityTimeout: DEFAULT_INACTIVITY_TIMEOUT,
      responsive: false,
      fluid: false,
      fill: false,
      html5: {
        // PiP can only render captions owned by the native video element.
        nativeTextTracks: true,
        vhs: {
          overrideNative: true,
          enableLowInitialPlaylist: false,
          useBandwidthFromLocalStorage: true,
          bufferBasedABR: true,
          maxPlaylistRetries: 3,
          limitRenditionByPlayerDimensions: true,
          useDevicePixelRatio: true
        }
      },
      controlBar: {
        remainingTimeDisplay: false,
        progressControl: false,
        playToggle: true,
        volumePanel: {
          inline: false,
          vertical: true
        },
        pictureInPictureToggle: !props.disablePictureInPictureToggle,
        fullscreenToggle: !props.disableFullscreenToggle,
        playbackRateMenuButton: false,
        chaptersButton: false,
        descriptionsButton: false,
        // Subtitles are chosen in the Audio & subtitles panel (AudioButton).
        subsCapsButton: false,
        audioTrackButton: false,
        liveDisplay: false,
        seekToLive: false,
        skipButtons: false,
        skipBackButton: false,
        skipForwardButton: false
      }
    })

    player.ready(function () {
      const savedAudioState = readSavedPlayerVolume()
      player.volume(savedAudioState.volume)
      player.muted(savedAudioState.muted)

      // Add quality button to control bar
      qualityButton = player.controlBar.addChild('QualityButton', {})
      qualityButton.hide()
      audioButton = player.controlBar.addChild('AudioButton', {})
      audioButton.hide()
      mobileSettingsButton = player.controlBar.addChild('MobileSettingsButton', {})
      mobileSettingsButton.hide()
      nextEpisodeButton = player.controlBar.addChild('NextEpisodeButton', {})
      setupStyledSubtitles()
      if (props.hasNextEpisode) {
        nextEpisodeButton.show()
      } else {
        nextEpisodeButton.hide()
      }

      reorderControlBar()
      setTimeout(reorderControlBar, 0)
      syncClipTimeDisplays()
      attachProgressBarOverlay()
      attachSeriesActionsOverlay()
      attachContentRatingOverlay()
      attachPlayerMenusOverlay()
      player.el().addEventListener('contextmenu', handlePlayerContextMenu)
      player.on('waiting', countStall)
      player.on('playing', () => {
        hasStartedPlayback = true
        showContentRatingOnce()
      })
      player.on('loadstart', () => {
        stallCount = 0
        rescueCount = 0
        upgradeCount = 0
        hasStartedPlayback = false
        inFlightSegment = null
      })
      startBufferRescue()
      updatePictureInPictureSupport()
      nextTick(attachMobilePiPOverlay)
      updateResponsiveControls()
      syncControlsLockedClass()
      if (props.controlsLocked) {
        captureLockedExpectedState()
      }

      // Emit 'play' event when video starts playing
      player.on('play', () => {
        if (props.controlsLocked && !applyingProgrammaticPlayback) {
          void restoreLockedPlayback()
          return
        }
        emit('play')
      })

      player.on('pause', () => {
        if (props.controlsLocked && !applyingProgrammaticPlayback) {
          void restoreLockedPlayback()
          return
        }
        emit('pause')
      })

      player.on('seeking', () => {
        if (props.controlsLocked && !applyingProgrammaticPlayback) {
          void restoreLockedPlayback()
        }
      })

      player.on('seeked', () => {
        if (props.controlsLocked && !applyingProgrammaticPlayback) {
          void restoreLockedPlayback()
          return
        }
        emit('seeked', { currentTime: Number(player.currentTime?.() || 0) })
      })

      // Update progress bar state from player
      player.on('timeupdate', () => {
        if (!isSeekingProgress.value) {
          currentTime.value = player.currentTime() || 0
        }
        enforceClipPlaybackBounds()
        syncClipTimeDisplays()
        if (props.controlsLocked && !lockedExpectedPaused && !applyingProgrammaticPlayback && !restoringLockedPlayback) {
          lockedExpectedTime = Number(player.currentTime?.() || currentTime.value || 0)
        }
        emitWatchProgress()
      })

      player.on('durationchange', () => {
        duration.value = player.duration() || 0
        applyInitialStartTime()
        syncClipTimeDisplays()
      })

      player.on('progress', () => {
        const buffered = player.buffered()
        if (buffered && buffered.length > 0) {
          bufferedEnd.value = buffered.end(buffered.length - 1)
        }
      })

      player.on('volumechange', persistPlayerVolume)

      const qualityLevels = player.qualityLevels?.()
      if (qualityLevels) {
        qualityLevels.on('addqualitylevel', updateQualityButtonVisibility)
        qualityLevels.on('addqualitylevel', markAudioSwitchReady)
        qualityLevels.on('removequalitylevel', updateQualityButtonVisibility)
        qualityLevels.on('change', updateQualityButtonVisibility)
        qualityLevels.on('addqualitylevel', updateMobileSettingsButtonVisibility)
        qualityLevels.on('change', updateMobileSettingsButtonVisibility)
      }
      // Re-check once playback is underway so a quality list populated before
      // (or without) the events above can't leave the selector hidden.
      player.on(['loadeddata', 'canplay', 'playing'], syncQualityControls)
      player.on('loadstart', scheduleQualityRechecks)

      const audioTracks = player.audioTracks?.()
      if (audioTracks) {
        audioTracks.on?.('addtrack', updateAudioButtonVisibility)
        audioTracks.on?.('removetrack', updateAudioButtonVisibility)
        audioTracks.on?.('change', updateAudioButtonVisibility)
        audioTracks.on?.('addtrack', updateMobileSettingsButtonVisibility)
        audioTracks.on?.('removetrack', updateMobileSettingsButtonVisibility)
        audioTracks.on?.('change', updateMobileSettingsButtonVisibility)
        audioTracks.on?.('addtrack', scheduleTrackPreferenceApply)
        audioTracks.on?.('change', persistSelectedAudioLanguage)
      }

      const textTracks = player.textTracks?.()
      if (textTracks) {
        textTracks.on?.('addtrack', updateResponsiveControls)
        textTracks.on?.('removetrack', updateResponsiveControls)
        textTracks.on?.('change', updateResponsiveControls)
        textTracks.on?.('addtrack', scheduleTrackPreferenceApply)
        textTracks.on?.('change', persistSelectedCaptionLanguage)
        textTracks.on?.('change', () => styledSubtitles?.sync())
      }

      player.on('loadedmetadata', updateQualityButtonVisibility)
      // A new VHS controller is created per source, so patch on every load.
      player.on(['loadstart', 'loadedmetadata'], patchVhsFullscreenSwitch)
      FULLSCREEN_EVENTS.forEach((name) => document.addEventListener(name, markFullscreenTransition, true))
      player.on('loadedmetadata', () => {
        resetAudioButtonMenu()
        audioButton?.buildMenu?.()
        updateAudioButtonVisibility()
        updateMobileSettingsButtonVisibility()
        updatePictureInPictureSupport()
        nextTick(attachMobilePiPOverlay)
        applyInitialStartTime()
        audioSwitchReady = true
        scheduleTrackPreferenceApply()
      })
      player.on('fullscreenchange', updateQualityButtonVisibility)
      player.on('fullscreenchange', updateAudioButtonVisibility)
      player.on('fullscreenchange', updateMobileSettingsButtonVisibility)
      player.on('fullscreenchange', syncFullscreenActivityListeners)
      player.on('fullscreenchange', attachProgressBarOverlay)
      player.on('fullscreenchange', attachPlayerMenusOverlay)
      player.on('fullscreenchange', closeContextMenu)
      player.on('fullscreenchange', attachSeriesActionsOverlay)
      player.on('fullscreenchange', attachContentRatingOverlay)
      player.on('fullscreenchange', attachMobilePiPOverlay)
      player.on('ended', () => {
        emitWatchProgress(true)
        emit('ended')
      })
      for (const event of ['useractive', 'userinactive', 'play', 'pause']) {
        player.on(event, syncControlBarShowing)
      }

      player.on('fullscreenchange', dumpPlayerDebugState)
      player.on('loadedmetadata', dumpPlayerDebugState)

      window.giltubePlayerDebug = {
        getPlayer: () => player,
        dump: dumpPlayerDebugState
      }

      document.addEventListener('keydown', handleKeyboardShortcuts)
      attachPlayerGestureListeners()

      // A failing HDR ladder (decoder refused HEVC, missing segments) must
      // never strand playback: fall back to the SDR master at the same time.
      player.on('error', () => {
        if (!player || !props.src) return
        if (isPlayingHDR.value) {
          console.warn('HDR playback failed, falling back to SDR')
          const resumeAt = Number(player.currentTime?.() || 0)
          hdrAvailable.value = false
          player.error(null)
          resetPlayerSourceState()
          void loadPlayerSource(baseSource(), { resumeAt, resume: true, skipHDR: true })
          return
        }
        if (isPlayingHEVC) {
          // Same for the HEVC ladder: back to H.264, for this session.
          console.warn('HEVC playback failed, falling back to H.264')
          hevcPlaybackFailed = true
          const resumeAt = Number(player.currentTime?.() || 0)
          player.error(null)
          resetPlayerSourceState()
          void loadPlayerSource(baseSource(), { resumeAt, resume: true })
          return
        }
        if (activeVersion.value) {
          // An alternate version that cannot play falls back to the main one.
          console.warn(`${activeVersion.value} version failed, falling back to the main version`)
          const resumeAt = Number(player.currentTime?.() || 0)
          player.error(null)
          activeVersion.value = ''
          emit('versionchange', '')
          resetPlayerSourceState()
          void loadPlayerSource(props.src, { resumeAt, resume: true })
        }
      })

      if (props.src && props.status === 'ready') {
        loadedMainSrc = props.src
        activeVersion.value = pickInitialVersion()
        if (activeVersion.value) emit('versionchange', activeVersion.value)
        void loadPlayerSource(baseSource())
      }
    })

  }
})

onBeforeUnmount(() => {
  styledSubtitles?.dispose()
  styledSubtitles = null
  clearQualityRechecks()
  if (versionBadgeTimer) clearTimeout(versionBadgeTimer)
  sourceLoadToken++
  if (isPlayingHDR.value) emit('hdrchange', false)
  if (activeVersion.value) emit('versionchange', '')
  if (skipIntroTimer) clearTimeout(skipIntroTimer)
  clearAdaptiveQualityLockTimer()
  stopMobileControlsWatcher()
  FULLSCREEN_ACTIVITY_EVENTS.forEach((name) => document.removeEventListener(name, reportFullscreenActivity, true))
  document.removeEventListener('keydown', handleKeyboardShortcuts)
  FULLSCREEN_EVENTS.forEach((name) => document.removeEventListener(name, markFullscreenTransition, true))
  closeContextMenu()
  closeStatsPanel()
  stopBufferRescue()
  if (fullscreenAbrTimer) {
    clearTimeout(fullscreenAbrTimer)
    fullscreenAbrTimer = null
  }
  if (window.giltubePlayerDebug?.getPlayer?.() === player) {
    delete window.giltubePlayerDebug
  }
  if (player) {
    emitWatchProgress(true)
    detachPlayerGestureListeners()
    const playerEl = player.el?.() as HTMLElement | undefined
    if (playerEl) {
      playerEl.classList.remove('giltube-controls-locked')
    }
    if (progressBarOverlay.value?.parentElement) {
      progressBarOverlay.value.parentElement.removeChild(progressBarOverlay.value)
    }
    if (seriesActionsOverlay.value?.parentElement) {
      seriesActionsOverlay.value.parentElement.removeChild(seriesActionsOverlay.value)
    }
    if (contentRatingOverlay.value?.parentElement) {
      contentRatingOverlay.value.parentElement.removeChild(contentRatingOverlay.value)
    }
    hideContentRating()
    if (mobilePiPOverlay.value?.parentElement) {
      mobilePiPOverlay.value.parentElement.removeChild(mobilePiPOverlay.value)
    }
    player.dispose()
    player = null
    qualityButton = null
    audioButton = null
    mobileSettingsButton = null
    nextEpisodeButton = null
  }
  if (shortcutOverlayTimer) {
    clearTimeout(shortcutOverlayTimer)
    shortcutOverlayTimer = null
  }
  if (trackPreferenceApplyTimer) {
    clearTimeout(trackPreferenceApplyTimer)
    trackPreferenceApplyTimer = null
  }
  if (trackPreferenceSaveTimer) {
    clearTimeout(trackPreferenceSaveTimer)
    trackPreferenceSaveTimer = null
  }
})

const setPlayingHDR = (playing: boolean) => {
  if (isPlayingHDR.value !== playing) {
    isPlayingHDR.value = playing
    emit('hdrchange', playing)
  }
  qualityButton?.toggleClass?.('vjs-hdr-active', playing)
  mobileSettingsButton?.toggleClass?.('vjs-hdr-active', playing)
}

const resetPlayerSourceState = () => {
  clearAdaptiveQualityLockTimer()
  adaptiveQualityLockApplied = false
  if (qualityButton) qualityButton.manualSelectionIndex = null
  trackPreferencesReady = false
  audioSwitchReady = false
  audioButton?.hide?.()
  mobileSettingsButton?.hide?.()
  resetAudioButtonMenu()
  if (mobileSettingsButton?.menu) {
    mobileSettingsButton.menu.innerHTML = ''
    mobileSettingsButton.menu.classList.remove('vjs-open')
  }
  if (qualityButton?.menu) {
    qualityButton.menu.innerHTML = ''
    qualityButton.menu.classList.remove('vjs-open')
  }
}

// Loads the SDR master, or its HDR sibling when the title has one, the device
// can present it and the viewer has not switched HDR off. SDR playback uses
// the HEVC sibling when the title has one and the browser decodes HEVC.
const loadPlayerSource = async (src: string, options: { resumeAt?: number, resume?: boolean, skipHDR?: boolean } = {}) => {
  if (!player) return
  const token = ++sourceLoadToken
  const hdrUrl = options.skipHDR ? '' : await probeHDRSource(src)
  if (!player || token !== sourceLoadToken) return
  if (!options.skipHDR) hdrAvailable.value = Boolean(hdrUrl)
  const useHDR = Boolean(hdrUrl) && hdrEnabled.value
  // HDR titles have no SDR HEVC ladder; only probe for one when playing SDR.
  const hevcUrl = useHDR || hdrUrl ? '' : await probeHEVCSource(src)
  if (!player || token !== sourceLoadToken) return
  isPlayingHEVC = Boolean(hevcUrl)
  const target = useHDR ? hdrUrl : (hevcUrl || src)
  setPlayingHDR(useHDR)
  audioSwitchReady = false
  trackPreferencesReady = false
  player.src({ src: target, type: inferSourceType(target) })
  scheduleQualityRechecks()
  if (options.resumeAt && options.resumeAt > 0) {
    const resumeAt = options.resumeAt
    player.one('loadedmetadata', () => {
      player?.currentTime(resumeAt)
      currentTime.value = resumeAt
      if (options.resume) player?.play?.()?.catch?.(() => {})
    })
  }
  updateQualityButtonVisibility()
  updateMobileSettingsButtonVisibility()
}

const setHDREnabled = (enabled: boolean) => {
  hdrEnabled.value = enabled
  try {
    localStorage.setItem(HDR_PREFERENCE_STORAGE_KEY, enabled ? '1' : '0')
  } catch {
    // The choice still applies to this session.
  }
  if (!player || !props.src || !hdrAvailable.value || enabled === isPlayingHDR.value) return
  const resumeAt = Number(player.currentTime?.() || 0)
  const resume = !player.paused?.()
  resetPlayerSourceState()
  // Keep the viewer's position; the initial start time was already applied.
  hasAppliedInitialStartTime = true
  void loadPlayerSource(baseSource(), { resumeAt, resume })
}

// Switches between the main version ('') and an alternate one ('imax') at
// the current position. persist remembers the choice for later titles.
const setVersion = (kind: string, persist = true) => {
  const next = versionChoices.value.some(version => version.kind === kind) ? kind : ''
  if (persist) {
    preferredVersion.value = next
    try {
      localStorage.setItem(VERSION_PREFERENCE_STORAGE_KEY, next)
    } catch {
      // The choice still applies to this session.
    }
  }
  if (next === activeVersion.value) return
  activeVersion.value = next
  emit('versionchange', next)
  flashVersionBadge()
  if (!player || !props.src || props.status !== 'ready') return
  const resumeAt = Number(player.currentTime?.() || 0)
  const resume = !player.paused?.()
  resetPlayerSourceState()
  if (resumeAt > 0) {
    // Keep the viewer's position; the initial start time no longer applies.
    hasAppliedInitialStartTime = true
    void loadPlayerSource(baseSource(), { resumeAt, resume })
  } else {
    // Not started yet: the initial start time still applies to the new source.
    void loadPlayerSource(baseSource())
  }
}

watch(
  () => versionChoices.value.map(version => `${version.kind}:${version.src}`).join('|'),
  () => {
    // A new title: its src watcher picks the version and loads it.
    if (!player || props.src !== loadedMainSrc) return
    if (activeVersion.value && !versionChoices.value.some(version => version.kind === activeVersion.value)) {
      setVersion('', false)
    } else if (!activeVersion.value && pickInitialVersion()) {
      setVersion(pickInitialVersion(), false)
    }
    // The desktop quality menu is built once per source; add the version items.
    qualityButton?.buildMenu?.()
    updateQualityButtonVisibility()
    updateMobileSettingsButtonVisibility()
  }
)

watch(
  () => props.src,
  (newSrc) => {
    if (player && newSrc && props.status === 'ready') {
      // A new title gets its own rating card; an HDR/quality swap does not
      // change src, so it never re-shows.
      contentRatingShown = false
      hideContentRating()
      resetPlayerSourceState()
      hasAppliedInitialStartTime = false
      lastProgressEmitAt = 0
      loadedMainSrc = newSrc
      const nextVersion = pickInitialVersion()
      if (nextVersion !== activeVersion.value) {
        activeVersion.value = nextVersion
        emit('versionchange', nextVersion)
      }
      void loadPlayerSource(baseSource())
    }
  }
)

watch(
  () => props.status,
  (newStatus) => {
    if (newStatus === 'processing' && player) {
      player.pause()
    }
  }
)

// Resuming or starting over skips the playback intro, so the feature can be
// playing before the page has loaded its rating; show the card on arrival.
watch(
  () => [contentRatingText.value.rating, props.contentWarning],
  ([rating, warning]) => {
    if ((rating || warning) && player && !player.paused?.()) showContentRatingOnce()
  }
)

watch(
  () => props.standby,
  (standby) => {
    if (!player) return
    if (standby) {
      player.pause?.()
    } else if (props.autoplay) {
      player.play?.()?.catch?.(() => {})
    }
  }
)

watch(
  () => props.startTimeSeconds,
  () => {
    hasAppliedInitialStartTime = false
    applyInitialStartTime()
  }
)

watch(
  () => props.controlsLocked,
  (locked) => {
    syncControlsLockedClass()
    if (locked) {
      captureLockedExpectedState()
    }
  }
)

watch(
  () => props.hasNextEpisode,
  (hasNext) => {
    if (!nextEpisodeButton) return
    if (hasNext) {
      nextEpisodeButton.show()
    } else {
      nextEpisodeButton.hide()
    }
  }
)
</script>

<style scoped>
.giltube-player-menus {
  position: absolute;
  inset: 0;
  z-index: 60;
  pointer-events: none;
}

.giltube-context-menu {
  position: absolute;
  min-width: 200px;
  padding: 6px 0;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  background: rgba(24, 24, 27, 0.94);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(8px);
  pointer-events: auto;
}

.giltube-context-menu-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 12px;
  padding: 9px 14px;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  transition: background-color 120ms ease;
}

.giltube-context-menu-item:hover,
.giltube-context-menu-item:focus-visible {
  background: rgba(255, 255, 255, 0.1);
  outline: none;
}

.giltube-context-menu-item svg {
  width: 18px;
  height: 18px;
  flex: none;
}

.giltube-context-menu-check {
  margin-left: auto;
  color: rgb(var(--gt-primary-400));
}

.giltube-stats-panel {
  position: absolute;
  top: 12px;
  right: 12px;
  width: min(360px, calc(100% - 24px));
  max-height: calc(100% - 80px);
  overflow-y: auto;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.78);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  color: #e4e4e7;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 1.45;
  pointer-events: auto;
  user-select: text;
  backdrop-filter: blur(6px);
}

.giltube-stats-header {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 6px 6px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.6);
  color: rgb(var(--gt-primary-300));
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.giltube-stats-close {
  display: flex;
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: #a1a1aa;
  font-size: 16px;
  line-height: 1;
  transition: background-color 120ms ease, color 120ms ease;
}

.giltube-stats-close:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.giltube-stats-rows {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  column-gap: 12px;
  row-gap: 2px;
  margin: 0;
  padding: 8px 12px 10px;
}

.giltube-stats-rows dt {
  color: #a1a1aa;
  font-weight: 600;
  text-align: right;
  white-space: nowrap;
}

.giltube-stats-rows dd {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
  margin: 0;
  overflow-wrap: anywhere;
}

.giltube-stats-meter {
  position: relative;
  display: block;
  flex: 1;
  min-width: 40px;
  max-width: 90px;
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
}

.giltube-stats-meter > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: rgb(var(--gt-primary-500));
  transition: width 300ms ease;
}

.video-player-container {
  height: 250px;
  isolation: isolate;
  z-index: 0;
}

@media (min-width: 768px) {
  .video-player-container {
    height: clamp(500px, 70vh, 780px);
  }
}

.progress-bar-overlay {
  pointer-events: auto;
  z-index: 50 !important;
  opacity: 1;
  visibility: visible;
  overflow: visible !important;
  transition: opacity 0.25s ease, visibility 0.25s ease;
}

.progress-bar-overlay:hover {
  height: 7px !important;
}

.progress-bar-overlay-locked {
  cursor: not-allowed !important;
  opacity: 0.7;
}

.player-shortcut-overlay {
  pointer-events: none;
  position: absolute;
  inset: 0;
  z-index: 85;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: shortcut-overlay-pop 650ms ease forwards;
}

.player-shortcut-overlay-left {
  justify-content: flex-start;
  padding-left: 18%;
}

.player-shortcut-overlay-right {
  justify-content: flex-end;
  padding-right: 18%;
}

.player-shortcut-overlay span {
  display: inline-flex;
  min-width: 3.25rem;
  min-height: 3.25rem;
  padding: 0 0.9rem;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(0, 0, 0, 0.42);
  color: rgba(255, 255, 255, 0.96);
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: clamp(0.9rem, 2.8vw, 1.55rem);
  font-weight: 900;
  letter-spacing: 0.04em;
  line-height: 1;
  text-shadow: 0 4px 18px rgba(0, 0, 0, 0.75);
  box-shadow: 0 18px 55px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(10px);
}

@keyframes shortcut-overlay-pop {
  0% {
    opacity: 0;
    transform: scale(0.86);
  }
  15% {
    opacity: 1;
    transform: scale(1);
  }
  72% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(1.08);
  }
}

:deep(.video-js.giltube-controls-locked .vjs-tech),
:deep(.video-js.giltube-controls-locked .vjs-play-control),
:deep(.video-js.giltube-controls-locked .vjs-progress-control),
:deep(.video-js.giltube-controls-locked .vjs-big-play-button) {
  pointer-events: none !important;
  cursor: not-allowed !important;
}

:deep(.video-js.giltube-controls-locked .vjs-play-control),
:deep(.video-js.giltube-controls-locked .vjs-progress-control),
:deep(.video-js.giltube-controls-locked .vjs-big-play-button) {
  opacity: 0.45 !important;
}

.content-card-stack {
  position: absolute;
  left: 1.25rem;
  top: 1.25rem;
  z-index: 85;
  width: min(32rem, calc(100% - 2.5rem));
  pointer-events: none;
}

/* Both cards share one spot so the warning crossfades into the rating. */
.content-rating-overlay {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  width: max-content;
  max-width: 100%;
  align-items: stretch;
  gap: 0.75rem;
  border-left: 3px solid rgb(var(--gt-primary));
  background: linear-gradient(90deg, rgb(0 0 0 / 0.62), rgb(0 0 0 / 0));
  padding: 0.45rem 2.5rem 0.45rem 0.8rem;
  color: #fff;
  pointer-events: none;
  opacity: 0;
  transform: translateX(-0.5rem);
  transition: opacity 400ms ease, transform 400ms ease;
}

.content-rating-overlay.is-visible {
  opacity: 1;
  transform: none;
}

.content-rating-overlay__rating {
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.content-rating-overlay__descriptors {
  align-self: center;
  font-size: 0.85rem;
  line-height: 1.25;
  color: rgb(255 255 255 / 0.85);
}

.content-warning-card {
  max-width: min(26rem, 100%);
}

.content-warning-card .content-rating-overlay__descriptors {
  font-size: 0.95rem;
  line-height: 1.35;
  color: #fff;
}

:deep(.video-js .content-card-stack) {
  position: absolute;
  left: 1.25rem;
  top: 1.25rem;
}

:deep(.video-js.vjs-fullscreen .content-card-stack) {
  left: 2.5rem;
  top: 2.5rem;
  transform-origin: left top;
  scale: 1.35;
}

@media (max-width: 640px) {
  .content-card-stack {
    left: 0.75rem;
    top: 0.75rem;
  }
  .content-rating-overlay {
    padding-right: 1.5rem;
  }
  .content-warning-card .content-rating-overlay__descriptors {
    font-size: 0.8rem;
  }
  .content-rating-overlay__rating {
    font-size: 0.9rem;
  }
  .content-rating-overlay__descriptors {
    font-size: 0.75rem;
  }
}

.series-player-actions {
  position: absolute;
  right: 1rem;
  bottom: 4.75rem;
  z-index: 90;
  max-width: calc(100% - 2rem);
  pointer-events: none;
}

:deep(.video-js .series-player-actions) {
  position: absolute;
  right: 1rem;
  bottom: 4.75rem;
  z-index: 90;
  max-width: calc(100% - 2rem);
  pointer-events: none;
}

:deep(.video-js .series-player-actions button),
.series-player-actions button {
  min-height: 44px;
  padding: 0.75rem 1rem;
  border: 1px solid rgba(0, 0, 0, 0.35);
  background: rgba(255, 255, 255, 0.96) !important;
  color: #000 !important;
  font-size: 0.875rem;
  font-weight: 800;
  line-height: 1;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.2);
  pointer-events: auto;
}

:deep(.video-js .series-player-actions button.skip-intro-button),
.series-player-actions button.skip-intro-button {
  transition: opacity 0.5s ease, background-color 0.15s ease;
}

:deep(.video-js .series-player-actions button.skip-intro-faded),
.series-player-actions button.skip-intro-faded {
  opacity: 0;
  pointer-events: none;
}

:deep(.video-js .series-player-actions button:hover),
.series-player-actions button:hover {
  background: #fff !important;
}

:deep(.video-js.vjs-fullscreen .series-player-actions) {
  bottom: 5.5rem;
  right: 1.5rem;
  z-index: 90;
}

:deep(.video-js.vjs-fullscreen .series-player-actions button) {
  min-height: 52px;
  padding: 0.9rem 1.15rem;
  font-size: 1rem;
}

:deep(.video-js.vjs-user-inactive .progress-bar-overlay),
:deep(.video-js.vjs-fullscreen.vjs-user-inactive .progress-bar-overlay) {
  opacity: 0;
  visibility: hidden;
  transform: translateY(4px);
}

:deep(.video-js.vjs-user-active .progress-bar-overlay),
:deep(.video-js.vjs-fullscreen.vjs-user-active .progress-bar-overlay) {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.progress-bar-overlay:hover .seek-indicator {
  opacity: 1 !important;
}

.seek-preview-label {
  position: absolute;
  bottom: 15px;
  z-index: 2;
  min-width: 3rem;
  padding: 0.25rem 0.45rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.96);
  color: #111;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.75rem;
  font-weight: 800;
  line-height: 1;
  text-align: center;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.42);
  transform: translateX(-50%);
  pointer-events: none;
  white-space: nowrap;
}

.mobile-pip-overlay {
  display: none;
  position: absolute;
  right: 0.75rem;
  top: 0.75rem;
  z-index: 70;
  height: 40px;
  width: 40px;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(0, 0, 0, 0.68);
  color: #fff;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
  pointer-events: auto;
  transition: opacity 160ms ease, transform 160ms ease, visibility 160ms ease, background-color 160ms ease;
}

.mobile-pip-overlay:hover {
  background: rgba(0, 0, 0, 0.82);
}

.mobile-pip-overlay svg {
  height: 22px;
  width: 22px;
}

:deep(.video-js.vjs-user-inactive .mobile-pip-overlay),
:deep(.video-js.vjs-fullscreen.vjs-user-inactive .mobile-pip-overlay) {
  opacity: 0;
  visibility: hidden;
  transform: translateY(-4px);
  pointer-events: none;
}

:deep(.video-js.vjs-user-active .mobile-pip-overlay),
:deep(.video-js.vjs-fullscreen.vjs-user-active .mobile-pip-overlay) {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

:deep(.video-js) {
  width: 100%;
  height: 100%;
  background-color: #000;
  isolation: isolate;
  z-index: 0;
}

:deep(.vjs-tech) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

:deep(.vjs-player) {
  height: 100%;
}

:deep(.vjs-menu) {
  background-color: #1a1a1a;
  border: 1px solid #333;
}

:deep(.vjs-menu-item) {
  color: white;
  padding: 8px 12px;
  border-bottom: 1px solid #333;
}

:deep(.vjs-menu-item:last-child) {
  border-bottom: none;
}

:deep(.vjs-menu-item:hover) {
  background-color: rgb(var(--gt-primary-500));
  color: rgb(var(--gt-on-primary));
}

:deep(.vjs-menu-item.vjs-selected) {
  background-color: rgb(var(--gt-primary-500));
  color: rgb(var(--gt-on-primary));
  font-weight: bold;
}

:deep(.vjs-text-track-settings) {
  background-color: #111827;
  color: #f3f4f6;
  border-color: #374151;
}

:deep(.vjs-text-track-settings legend),
:deep(.vjs-text-track-settings label),
:deep(.vjs-text-track-settings span),
:deep(.vjs-text-track-settings .vjs-label) {
  color: #f3f4f6;
}

:deep(.vjs-text-track-settings select) {
  background-color: #1f2937;
  color: #f9fafb;
  border: 1px solid #4b5563;
}

:deep(.vjs-text-track-settings option) {
  background-color: #111827;
  color: #f9fafb;
}

:deep(.vjs-text-track-settings .vjs-track-settings-controls button) {
  background-color: #374151;
  color: #f9fafb;
  border-color: #4b5563;
}

:deep(.vjs-text-track-settings .vjs-track-settings-controls button:hover) {
  background-color: #4b5563;
}

:deep(.vjs-skip-backward),
:deep(.vjs-skip-forward),
:deep([class*="skip-backward"]),
:deep([class*="skip-forward"]) {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  visibility: hidden !important;
  position: absolute !important;
  left: -9999px !important;
}

:deep(.vjs-control-bar) {
  background: linear-gradient(to top, rgba(0, 0, 0, 0.9), transparent);
  position: absolute;
  z-index: 30 !important;
  display: flex !important;
  align-items: center !important;
  padding: 8px 12px !important;
  gap: 4px !important;
  width: 100% !important;
  box-sizing: border-box;
}

:deep(.vjs-control-bar .vjs-control) {
  position: relative;
  z-index: 31;
  color: #fff !important;
  opacity: 1 !important;
  visibility: visible !important;
  flex-shrink: 0;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 28px !important;
  margin: 0 !important;
  padding: 0 6px !important;
  line-height: 1 !important;
}

:deep(.vjs-control-bar .vjs-control.vjs-hidden),
:deep(.vjs-control-bar .vjs-button.vjs-hidden),
:deep(.vjs-control-bar .vjs-hidden) {
  display: none !important;
  width: 0 !important;
  min-width: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  visibility: hidden !important;
}

:deep(.giltube-control-group) {
  display: flex !important;
  align-items: center !important;
  gap: 4px;
  min-width: 0;
}

:deep(.giltube-control-group-left) {
  flex: 0 0 auto;
}

:deep(.giltube-control-group-spacer) {
  flex: 1 1 auto;
}

:deep(.giltube-control-group-right) {
  flex: 0 0 auto;
  margin-left: auto;
}

:deep(.vjs-current-time),
:deep(.vjs-time-divider),
:deep(.vjs-duration) {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  margin: 0 !important;
  padding: 0 !important;
  font-family: monospace;
  font-size: 12px;
  font-weight: normal;
  line-height: 1 !important;
}

:deep(.vjs-current-time-display),
:deep(.vjs-duration-display),
:deep(.vjs-remaining-time-display) {
  display: inline-flex !important;
  align-items: center !important;
}

:deep(.video-js.giltube-clip-range .vjs-current-time),
:deep(.video-js.giltube-clip-range .vjs-time-divider),
:deep(.video-js.giltube-clip-range .vjs-duration) {
  display: none !important;
}

.clip-relative-time-display {
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);
}

:deep(.vjs-time-divider) {
  display: inline-flex !important;
  min-width: auto !important;
  width: auto !important;
  padding: 0 2px !important;
}

:deep(.vjs-remaining-time) {
  display: none !important;
}

:deep(.video-js.vjs-fullscreen .vjs-control-bar) {
  background: rgba(0, 0, 0, 0.92) !important;
}

:deep(.video-js.vjs-fullscreen .vjs-button::before),
:deep(.video-js.vjs-fullscreen .vjs-icon-placeholder::before),
:deep(.video-js.vjs-fullscreen .vjs-icon-placeholder) {
  color: #fff !important;
  opacity: 1 !important;
  visibility: visible !important;
  display: block !important;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.9);
}

:deep(.vjs-button) {
  color: white;
}

:deep(.vjs-button:hover) {
  text-shadow: 0 0 1em #fff;
}

:deep(.vjs-progress-control) {
  display: none !important;
}

:deep(.vjs-play-progress) {
  background-color: rgb(var(--gt-primary-500));
}

:deep(.vjs-quality-levels-button) {
  margin-left: 10px;
  order: 20;
}

:deep(.vjs-quality-levels-button .vjs-icon-placeholder) {
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.vjs-quality-levels-button::before) {
  content: '⚙';
  font-size: 16px;
}

:deep(.vjs-quality-button) {
  font-size: 12px;
  color: white;
  cursor: pointer;
  padding: 0 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  background-color: transparent !important;
  border: none;
  width: auto;
  gap: 3px;
  touch-action: manipulation;
  line-height: 1;
}

:deep(.vjs-audio-button) {
  color: white;
  cursor: pointer;
  padding: 0 !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: transparent !important;
  border: none;
  width: 40px !important;
  min-width: 40px;
  min-width: 36px;
  touch-action: manipulation;
  line-height: 1;
}

:deep(.vjs-mobile-settings-button) {
  display: none !important;
  position: relative;
  color: white;
  cursor: pointer;
  padding: 0 8px;
  align-items: center;
  justify-content: center;
  height: 28px;
  width: 32px;
  background-color: transparent !important;
  border: none;
  touch-action: manipulation;
  line-height: 1;
}

:deep(.vjs-mobile-settings-button::before) {
  content: none !important;
  display: none !important;
}

:deep(.vjs-mobile-settings-button .vjs-icon-placeholder) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  line-height: 1;
}

:deep(.vjs-next-episode-button) {
  width: 40px !important;
  min-width: 40px;
  padding: 0 !important;
}

:deep(.vjs-audio-button::before),
:deep(.vjs-next-episode-button::before) {
  content: none !important;
  display: none !important;
}

:deep(.vjs-next-episode-button .vjs-icon-placeholder) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
}

:deep(.vjs-next-episode-button .vjs-icon-placeholder svg) {
  height: 22px;
  width: 22px;
}

:deep(.vjs-next-episode-button .vjs-control-text) {
  display: none;
}

:deep(.vjs-quality-button .vjs-icon-placeholder) {
  display: inline-block;
  font-size: 18px;
  font-weight: 500;
}

:deep(.vjs-quality-button .vjs-control-text) {
  display: inline-block;
  font-size: 12px;
  font-weight: 500;
}

:deep(.vjs-quality-button:hover) {
  color: rgb(var(--gt-primary-500));
}

:deep(.vjs-hdr-badge) {
  display: none;
  padding: 1px 4px;
  border-radius: 3px;
  background: #f5c518;
  color: #111;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1.2;
}

:deep(.vjs-hdr-active .vjs-hdr-badge) {
  display: inline-block;
}

:deep(.vjs-mobile-settings-button.vjs-hdr-active .vjs-hdr-badge) {
  position: absolute;
  top: 2px;
  right: 0;
  pointer-events: none;
}

:deep(.vjs-quality-hdr-toggle.vjs-hdr-on) {
  color: #f5c518;
}

:deep(.vjs-quality-version-item.vjs-version-on) {
  color: #4fc3f7;
  font-weight: 700;
}

.version-badge {
  border: 1px solid rgba(79, 195, 247, 0.55);
  border-radius: 0.375rem;
  background: rgba(2, 12, 20, 0.72);
  color: #e1f5fe;
  padding: 0.2rem 0.6rem;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(6px);
}

.version-badge-enter-active,
.version-badge-leave-active {
  transition: opacity 0.25s ease;
}

.version-badge-enter-from,
.version-badge-leave-to {
  opacity: 0;
}

:deep(.vjs-quality-button:hover .vjs-control-text) {
  color: rgb(var(--gt-primary-500));
}

:deep(.vjs-audio-button:hover) {
  color: rgb(var(--gt-primary-500));
}

:deep(.vjs-audio-button .vjs-icon-placeholder) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

:deep(.vjs-audio-button .vjs-icon-placeholder svg) {
  width: 22px;
  height: 22px;
}

/* Audio & subtitles panel (AudioButton): two columns above the control bar. */
:deep(.vjs-tracks-panel) {
  position: absolute;
  right: 12px;
  bottom: 64px;
  /* Above the skip-intro / next-episode actions (90) and pop-out hint (70). */
  z-index: 95;
  display: none;
  flex-direction: column;
  width: min(600px, calc(100% - 24px));
  max-height: calc(100% - 84px);
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 0.12);
  border-radius: 14px;
  background: rgb(14 14 18 / 0.985);
  box-shadow: 0 18px 50px rgb(0 0 0 / 0.55);
  color: #fff;
  font-family: inherit;
  text-align: left;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

:deep(.vjs-tracks-panel.vjs-open) {
  display: flex;
}

:deep(.vjs-tracks-columns) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  min-height: 0;
  flex: 1 1 auto;
}

:deep(.vjs-tracks-columns.vjs-tracks-columns-single) {
  grid-template-columns: minmax(0, 1fr);
}

:deep(.vjs-tracks-column) {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 14px 8px 10px;
}

:deep(.vjs-tracks-column + .vjs-tracks-column) {
  border-left: 1px solid rgb(255 255 255 / 0.08);
}

:deep(.vjs-tracks-heading) {
  margin: 0 0 6px;
  padding: 0 12px;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.01em;
}

:deep(.vjs-tracks-list) {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  max-height: 340px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgb(255 255 255 / 0.25) transparent;
}

:deep(.vjs-tracks-item) {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 8px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgb(255 255 255 / 0.78);
  font: inherit;
  font-size: 14px;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}

:deep(.vjs-tracks-item:hover),
:deep(.vjs-tracks-item:focus-visible) {
  background: rgb(255 255 255 / 0.1);
  color: #fff;
  outline: none;
}

:deep(.vjs-tracks-item.vjs-selected) {
  color: #fff;
  font-weight: 700;
}

:deep(.vjs-tracks-check) {
  display: inline-flex;
  flex: 0 0 18px;
  width: 18px;
  height: 18px;
  visibility: hidden;
  color: rgb(var(--gt-primary-500));
}

:deep(.vjs-tracks-check svg) {
  width: 18px;
  height: 18px;
}

:deep(.vjs-tracks-item.vjs-selected .vjs-tracks-check) {
  visibility: visible;
}

:deep(.vjs-tracks-label) {
  min-width: 0;
  overflow-wrap: anywhere;
}

:deep(.vjs-tracks-footer) {
  flex: 0 0 auto;
  padding: 8px;
  border-top: 1px solid rgb(255 255 255 / 0.08);
}

:deep(.vjs-tracks-switch) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  padding: 8px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #fff;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
}

:deep(.vjs-tracks-switch:hover),
:deep(.vjs-tracks-switch:focus-visible) {
  background: rgb(255 255 255 / 0.08);
  outline: none;
}

:deep(.vjs-tracks-switch-label small) {
  display: block;
  margin-top: 2px;
  color: rgb(255 255 255 / 0.55);
  font-size: 12px;
  font-weight: 500;
}

:deep(.vjs-tracks-switch-track) {
  position: relative;
  flex: 0 0 40px;
  width: 40px;
  height: 22px;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.25);
  transition: background 0.15s ease;
}

:deep(.vjs-tracks-switch-track span) {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.15s ease;
}

:deep(.vjs-tracks-switch[aria-checked='true'] .vjs-tracks-switch-track) {
  background: rgb(var(--gt-primary-500));
}

:deep(.vjs-tracks-switch[aria-checked='true'] .vjs-tracks-switch-track span) {
  transform: translateX(18px);
}

@media (max-height: 420px) {
  :deep(.vjs-tracks-list) {
    max-height: none;
  }
}

:deep(.vjs-audio-button .vjs-control-text) {
  display: none;
}

:deep(.vjs-quality-menu) {
  position: absolute;
  bottom: 35px;
  right: 0;

  background-color: #1a1a1a;
  border: 1px solid #333;

  min-width: 85px;
  z-index: 100;

  display: none;

  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.5);

  overflow-y: auto;

  /* 🔥 KEY FIX */
  max-height: 40vh;
  /* or 200px–300px depending your taste */

  /* smoother mobile scroll */
  -webkit-overflow-scrolling: touch;
}


:deep(.vjs-quality-menu.vjs-open) {
  display: block !important;
}

:deep(.vjs-quality-menu-item) {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  color: white;
  min-height: 32px;
  padding: 8px 12px;
  border-bottom: 1px solid #333;
  border-left: none;
  border-right: none;
  border-top: none;
  border-radius: 0;
  background: transparent;
  cursor: pointer;
  user-select: none;
  font-size: 11px;
  line-height: 1.2;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  appearance: none;
  -webkit-appearance: none;
}

:deep(.vjs-quality-menu-item:last-child) {
  border-bottom: none;
}

:deep(.vjs-quality-menu-item:hover) {
  background-color: rgb(var(--gt-primary-500));
  color: rgb(var(--gt-on-primary));
}

:deep(.vjs-quality-menu-item.vjs-selected) {
  background-color: rgb(var(--gt-primary-500));
  color: rgb(var(--gt-on-primary));
  font-weight: bold;
}

:deep(.vjs-quality-menu-separator) {
  height: 1px;
  background-color: #333;
  margin: 0px 0;
}

:deep(.vjs-mobile-settings-menu) {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 56px;
  z-index: 40;
  display: none;
  max-height: min(360px, calc(100% - 72px));
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background-color: rgba(18, 18, 22, 0.98);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
  -webkit-overflow-scrolling: touch;
}

:deep(.vjs-mobile-settings-menu.vjs-open) {
  display: block !important;
}

:deep(.vjs-mobile-settings-heading) {
  padding: 8px 12px 4px;
  color: #9ca3af;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

:deep(.vjs-mobile-settings-item),
:deep(.vjs-mobile-settings-empty) {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  min-height: 34px;
  padding: 8px 12px;
  border: 0;
  border-bottom: 1px solid #333;
  border-radius: 0;
  background: transparent;
  color: white;
  font-size: 12px;
  line-height: 1.2;
  text-align: left;
  touch-action: manipulation;
  appearance: none;
  -webkit-appearance: none;
}

:deep(.vjs-mobile-settings-item:hover),
:deep(.vjs-mobile-settings-item.vjs-selected) {
  background-color: rgb(var(--gt-primary-500));
  color: rgb(var(--gt-on-primary));
  font-weight: 700;
}

:deep(.vjs-mobile-settings-back) {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #111827;
  font-weight: 700;
}
</style>

<style>
/* libass draws the showing track (styledSubtitles.ts): hide its native cues. */
.video-js.giltube-styled-subtitles-active video::cue {
  color: transparent !important;
  background: transparent !important;
  text-shadow: none !important;
  visibility: hidden;
}

.video-js.giltube-styled-subtitles-active video::-webkit-media-text-track-container,
.video-js.giltube-styled-subtitles-active .vjs-text-track-display {
  display: none !important;
}

.video-js canvas.JASSUB {
  z-index: 1;
}

.video-js .vjs-mobile-settings-button {
  display: none !important;
  position: relative !important;
  overflow: visible !important;
}

.video-js .vjs-mobile-settings-menu {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 56px;
  z-index: 40;
  display: none;
  max-height: min(360px, calc(100% - 72px));
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background-color: rgba(18, 18, 22, 0.98);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
  -webkit-overflow-scrolling: touch;
}

.video-js.vjs-fullscreen .vjs-mobile-settings-menu {
  bottom: 64px;
  z-index: 50;
}

.video-js .vjs-mobile-settings-menu.vjs-open {
  display: block !important;
}

.video-js .vjs-mobile-settings-back {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #111827;
  font-weight: 700;
}

.video-js.vjs-fullscreen .vjs-control-bar {
  background: linear-gradient(to top, rgba(0, 0, 0, 0.9), transparent) !important;
  background-color: rgba(0, 0, 0, 0.9) !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  display: flex !important;
  visibility: visible !important;
  opacity: 1 !important;
  z-index: 30 !important;
}

.video-js.vjs-fullscreen.vjs-user-active .vjs-control-bar {
  display: flex !important;
  visibility: visible !important;
  opacity: 1 !important;
  transform: translateY(0) !important;
  pointer-events: auto !important;
}

.video-js.vjs-fullscreen.vjs-user-inactive .vjs-control-bar {
  visibility: hidden !important;
  opacity: 0 !important;
  transform: translateY(100%) !important;
  pointer-events: none !important;
}

.video-js.vjs-fullscreen .vjs-control-bar .vjs-control,
.video-js.vjs-fullscreen .vjs-control-bar .vjs-button,
.video-js.vjs-fullscreen .vjs-control-bar .vjs-button::before,
.video-js.vjs-fullscreen .vjs-control-bar .vjs-icon-placeholder,
.video-js.vjs-fullscreen .vjs-control-bar .vjs-icon-placeholder::before {
  color: #fff !important;
  opacity: 1 !important;
  visibility: visible !important;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.9) !important;
}

/* Mobile responsiveness */
@media (max-width: 768px) {
  .video-js .vjs-mobile-settings-button {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
  }

  .video-js .vjs-quality-button,
  .video-js .vjs-audio-button,
  .video-js .vjs-subs-caps-button,
  .video-js .vjs-captions-button,
  .video-js .vjs-subtitles-button,
  .video-js .vjs-picture-in-picture-control,
  .video-js .vjs-picture-in-picture-toggle {
    display: none !important;
    flex: 0 0 0 !important;
    width: 0 !important;
    min-width: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    visibility: hidden !important;
  }

  .video-js .vjs-control-bar .giltube-mobile-native-track-hidden,
  .video-js.vjs-fullscreen .vjs-control-bar .giltube-mobile-native-track-hidden,
  .video-js.vjs-fullscreen .vjs-control-bar .giltube-mobile-native-track-hidden.vjs-button,
  .video-js.vjs-fullscreen .vjs-control-bar .giltube-mobile-native-track-hidden.vjs-control {
    display: none !important;
    flex: 0 0 0 !important;
    width: 0 !important;
    min-width: 0 !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    opacity: 0 !important;
    visibility: hidden !important;
    overflow: hidden !important;
    pointer-events: none !important;
  }

  :deep(.vjs-mobile-settings-button) {
    display: inline-flex !important;
  }

  :deep(.vjs-quality-button),
  :deep(.vjs-audio-button),
  :deep(.vjs-subs-caps-button),
  :deep(.vjs-captions-button),
  :deep(.vjs-subtitles-button),
  :deep(.vjs-picture-in-picture-control),
  :deep(.vjs-picture-in-picture-toggle) {
    display: none !important;
    flex: 0 0 0 !important;
    width: 0 !important;
    min-width: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    visibility: hidden !important;
  }

  .mobile-pip-overlay,
  :deep(.mobile-pip-overlay) {
    display: inline-flex;
  }

  /* Hide current time and duration, show only remaining time */
  :deep(.vjs-current-time) {
    display: none !important;
  }

  :deep(.vjs-time-divider) {
    display: none !important;
  }

  :deep(.vjs-duration) {
    display: none !important;
  }

  :deep(.vjs-remaining-time) {
    display: inline-flex !important;
    margin: 0 2px !important;
    padding: 0 2px !important;
    font-size: 10px !important;
  }

  :deep(.vjs-remaining-time-display) {
    font-size: 10px !important;
  }

  :deep(.vjs-control-bar) {
    padding: 8px 8px !important;
    gap: 2px !important;
  }

  /* Reduce control button padding and size */
  :deep(.vjs-control-bar .vjs-button) {
    padding: 4px 4px !important;
    width: 32px !important;
    height: 32px !important;
    font-size: 14px !important;
  }

  :deep(.vjs-control-bar .vjs-control) {
    padding: 0 4px !important;
    height: 32px !important;
  }

  :deep(.vjs-play-control) {
    width: 32px !important;
    height: 32px !important;
  }

  :deep(.vjs-volume-panel) {
    width: 30px !important;
  }

  :deep(.vjs-volume-control) {
    width: 30px !important;
  }

  :deep(.vjs-quality-button) {
    width: 32px !important;
    height: 32px !important;
  }

  :deep(.vjs-audio-button) {
    width: 32px !important;
    min-width: 32px;
    height: 32px !important;
  }

  :deep(.vjs-fullscreen-control) {
    width: 32px !important;
    height: 32px !important;
  }

  :deep(.vjs-picture-in-picture-toggle) {
    display: none !important;
    flex: 0 0 0 !important;
    width: 0 !important;
    min-width: 0 !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    visibility: hidden !important;
  }

  :deep(.giltube-control-group) {
    gap: 1px;
  }

  :deep(.giltube-control-group-spacer) {
    flex: 1 1 auto;
  }

  .progress-bar-overlay {
    height: 8px !important;
  }

  .progress-bar-overlay:hover {
    height: 12px !important;
  }

  .series-player-actions {
    right: 0.75rem;
    bottom: 5.25rem;
    gap: 0.5rem;
  }

  .series-player-actions button {
    min-height: 42px;
    padding: 0.65rem 0.85rem;
    font-size: 0.8125rem;
  }
}

@media (max-width: 400px) {
  :deep(.vjs-control-bar) {
    padding: 6px 4px !important;
    gap: 0 !important;
  }

  :deep(.vjs-control-bar .vjs-button) {
    padding: 0 !important;
    width: 26px !important;
    height: 26px !important;
    margin: 0 !important;
    font-size: 12px !important;
  }

  :deep(.vjs-control-bar .vjs-control) {
    padding: 0 !important;
    height: 26px !important;
  }

  :deep(.vjs-play-control) {
    width: 26px !important;
    height: 26px !important;
  }

  :deep(.vjs-volume-panel) {
    width: 24px !important;
  }

  :deep(.vjs-volume-control) {
    width: 24px !important;
  }

  :deep(.vjs-quality-button) {
    width: 26px !important;
    height: 26px !important;
  }

  :deep(.vjs-fullscreen-control) {
    width: 26px !important;
    height: 26px !important;
  }

  :deep(.vjs-picture-in-picture-toggle) {
    display: none !important;
    flex: 0 0 0 !important;
    width: 0 !important;
    min-width: 0 !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    visibility: hidden !important;
  }

  :deep(.vjs-remaining-time) {
    font-size: 8px !important;
    margin: 0 !important;
    padding: 0 !important;
    white-space: nowrap;
  }

  :deep(.giltube-control-group) {
    gap: 0;
  }

  .progress-bar-overlay {
    height: 10px !important;
  }

  .progress-bar-overlay:hover {
    height: 14px !important;
  }
}

@media (max-width: 340px) {
  :deep(.vjs-control-bar) {
    padding: 4px 2px !important;
    gap: 0 !important;
  }

  :deep(.vjs-control-bar .vjs-button) {
    padding: 0 !important;
    width: 24px !important;
    height: 24px !important;
    margin: 0 !important;
    font-size: 11px !important;
  }

  :deep(.vjs-control-bar .vjs-control) {
    padding: 0 !important;
    height: 24px !important;
  }

  :deep(.vjs-play-control) {
    width: 24px !important;
    height: 24px !important;
  }

  :deep(.vjs-volume-panel) {
    width: 22px !important;
  }

  :deep(.vjs-volume-control) {
    width: 22px !important;
  }

  :deep(.vjs-quality-button) {
    width: 24px !important;
    height: 24px !important;
  }

  :deep(.vjs-fullscreen-control) {
    width: 24px !important;
    height: 24px !important;
  }

  :deep(.vjs-picture-in-picture-toggle) {
    display: none !important;
    flex: 0 0 0 !important;
    width: 0 !important;
    min-width: 0 !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    visibility: hidden !important;
  }

  :deep(.vjs-remaining-time) {
    font-size: 7px !important;
    margin: 0 !important;
    padding: 0 !important;
    white-space: nowrap;
  }

  :deep(.vjs-time-control) {
    width: unset !important;
  }

  :deep(.giltube-control-group) {
    gap: 0;
  }

  .progress-bar-overlay {
    height: 12px !important;
  }

  .progress-bar-overlay:hover {
    height: 16px !important;
  }
}
</style>
