<template>
  <section class="space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="text-2xl font-bold text-white">{{ t('moderation.admin.title') }}</h2>
        <p class="mt-1 max-w-3xl text-sm text-zinc-400">{{ t('moderation.admin.subtitle') }}</p>
      </div>
      <button type="button" class="rounded-lg bg-zinc-800 px-3 py-2 text-sm transition hover:bg-zinc-700" @click="refreshAll">{{ t('moderation.admin.refresh') }}</button>
    </div>

    <p v-if="error" class="rounded-lg border border-red-500/30 bg-red-950/40 p-3 text-sm text-red-200" role="alert">{{ error }}</p>
    <p v-if="message" class="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3 text-sm text-emerald-200" role="status">{{ message }}</p>

    <!-- Status -->
    <div v-if="overview" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-xl border border-white/[0.07] bg-zinc-900 p-4">
        <p class="text-xs text-zinc-500">{{ t('moderation.admin.sidecar') }}</p>
        <p class="mt-1 font-semibold" :class="!overview.sidecar.configured ? 'text-zinc-400' : overview.sidecar.healthy ? 'text-emerald-300' : 'text-red-300'">
          {{ !overview.sidecar.configured ? t('moderation.admin.sidecarOff') : overview.sidecar.healthy ? t('moderation.admin.sidecarOk') : t('moderation.admin.sidecarDown') }}
        </p>
        <p class="mt-2 text-xs text-zinc-500">{{ t('moderation.admin.catalog') }}</p>
        <p class="text-sm text-zinc-200">{{ t('moderation.admin.catalogValue', { done: overview.catalog.fingerprinted, total: overview.catalog.tracks }) }}</p>
      </div>
      <button type="button" class="rounded-xl border border-white/[0.07] bg-zinc-900 p-4 text-left transition hover:bg-zinc-800" @click="filter = 'review'">
        <p class="text-xs text-zinc-500">{{ t('moderation.admin.pendingReview') }}</p>
        <p class="mt-1 text-2xl font-bold tabular-nums" :class="overview.pending_review ? 'text-amber-300' : 'text-white'">{{ overview.pending_review }}</p>
      </button>
      <button type="button" class="rounded-xl border border-white/[0.07] bg-zinc-900 p-4 text-left transition hover:bg-zinc-800" @click="filter = 'appeals'">
        <p class="text-xs text-zinc-500">{{ t('moderation.admin.pendingAppeals') }}</p>
        <p class="mt-1 text-2xl font-bold tabular-nums" :class="overview.pending_appeals ? 'text-amber-300' : 'text-white'">{{ overview.pending_appeals }}</p>
      </button>
      <div class="rounded-xl border border-white/[0.07] bg-zinc-900 p-4">
        <p class="text-xs text-zinc-500">{{ t('moderation.admin.activeWarnings') }} · {{ t('moderation.admin.musicNotices') }}</p>
        <p class="mt-1 text-2xl font-bold tabular-nums text-white">{{ overview.active_warnings }} · {{ overview.music_notices }}</p>
        <p class="mt-2 text-xs text-zinc-500">{{ t('moderation.admin.queue') }}</p>
        <p class="text-sm text-zinc-200">{{ t('moderation.admin.queueValue', { queued: overview.scans.queued || 0, running: overview.scans.running || 0, failed: overview.scans.failed || 0 }) }}</p>
      </div>
    </div>
    <div v-if="overview?.unscanned_videos" class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-zinc-900/60 px-4 py-3 text-sm">
      <span class="text-zinc-300">{{ t('moderation.admin.unscanned', { count: overview.unscanned_videos }) }}</span>
      <button type="button" class="rounded-lg bg-zinc-100 px-3 py-1.5 font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-40" :disabled="busy" @click="backfill">
        {{ t('moderation.admin.backfill') }}
      </button>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="option in filterOptions"
        :key="option"
        type="button"
        class="rounded-full px-3 py-1.5 text-sm transition"
        :class="filter === option ? 'bg-zinc-100 text-zinc-950' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'"
        @click="filter = option"
      >
        {{ t(`moderation.admin.filters.${option}`) }}
      </button>
    </div>

    <!-- Settings -->
    <form v-if="filter === 'settings' && settingsForm" class="grid gap-5 rounded-2xl border border-white/[0.07] bg-zinc-950 p-5" @submit.prevent="saveSettings">
      <label class="flex items-center gap-3 text-sm text-zinc-200">
        <input v-model="settingsForm.enabled" type="checkbox" class="h-4 w-4 accent-primary-600">
        {{ t('moderation.admin.settings.enabled') }}
      </label>
      <label class="flex items-center gap-3 text-sm text-zinc-200">
        <input v-model="settingsForm.music_enabled" type="checkbox" class="h-4 w-4 accent-primary-600">
        {{ t('moderation.admin.settings.musicEnabled') }}
      </label>
      <div>
        <p class="text-sm font-semibold text-zinc-200">{{ t('moderation.admin.settings.thresholds') }}</p>
        <p class="mt-1 text-xs text-zinc-500">{{ t('moderation.admin.settings.thresholdsHelp') }}</p>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full min-w-[40rem] text-left text-sm">
            <thead class="text-xs text-zinc-500">
              <tr>
                <th class="py-2 pr-3" />
                <th class="py-2 pr-3">{{ t('moderation.admin.settings.review') }}</th>
                <th class="py-2 pr-3">{{ t('moderation.admin.settings.auto') }}</th>
                <th class="py-2 pr-3">{{ t('moderation.admin.settings.minReviewFrames') }}</th>
                <th class="py-2 pr-3">{{ t('moderation.admin.settings.minAutoFrames') }}</th>
                <th class="py-2 pr-3">{{ t('moderation.admin.settings.autoFraction') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="category in categories" :key="category">
                <td class="py-1.5 pr-3 font-semibold text-zinc-200">{{ t(`moderation.category.${category}`) }}</td>
                <td class="py-1.5 pr-3"><input v-model.number="settingsForm.categories[category].review" type="number" step="0.01" min="0.01" max="0.99" class="w-24 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-white"></td>
                <td class="py-1.5 pr-3"><input v-model.number="settingsForm.categories[category].auto" type="number" step="0.01" min="0.01" max="1" class="w-24 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-white"></td>
                <td class="py-1.5 pr-3"><input v-model.number="settingsForm.categories[category].min_review_frames" type="number" min="1" class="w-20 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-white"></td>
                <td class="py-1.5 pr-3"><input v-model.number="settingsForm.categories[category].min_auto_frames" type="number" min="1" class="w-20 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-white"></td>
                <td class="py-1.5 pr-3"><input v-model.number="settingsForm.categories[category].auto_fraction" type="number" step="0.01" min="0" max="1" class="w-24 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-white"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label class="grid gap-1.5 text-sm text-zinc-300">
          {{ t('moderation.admin.settings.autoAction') }}
          <select v-model="settingsForm.auto_action" class="rounded-lg border border-white/10 bg-zinc-900 px-2 py-2 text-white">
            <option v-for="action in autoActions" :key="action" :value="action">{{ t(`moderation.action.${action}`) }}</option>
          </select>
        </label>
        <label class="grid gap-1.5 text-sm text-zinc-300">
          {{ t('moderation.admin.settings.strikeDays') }}
          <input v-model.number="settingsForm.strike_days" type="number" min="1" class="rounded-lg border border-white/10 bg-zinc-900 px-2 py-2 text-white">
        </label>
        <label class="grid gap-1.5 text-sm text-zinc-300">
          {{ t('moderation.admin.settings.strikesToBan') }}
          <input v-model.number="settingsForm.strikes_to_ban" type="number" min="1" class="rounded-lg border border-white/10 bg-zinc-900 px-2 py-2 text-white">
        </label>
        <label class="grid gap-1.5 text-sm text-zinc-300">
          {{ t('moderation.admin.settings.musicMinSeconds') }}
          <input v-model.number="settingsForm.music_min_seconds" type="number" min="1" class="rounded-lg border border-white/10 bg-zinc-900 px-2 py-2 text-white">
        </label>
      </div>
      <div>
        <button type="submit" class="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-40" :disabled="busy">
          {{ t('moderation.admin.settings.save') }}
        </button>
      </div>
    </form>

    <!-- Scans -->
    <div v-else-if="filter === 'scans'" class="overflow-x-auto rounded-2xl border border-white/[0.07]">
      <table class="w-full min-w-[48rem] text-left text-sm">
        <thead class="bg-zinc-900 text-xs text-zinc-500">
          <tr>
            <th class="px-3 py-2">{{ t('moderation.video') }}</th>
            <th class="px-3 py-2">{{ t('moderation.admin.scansStatus') }}</th>
            <th class="px-3 py-2">{{ t('moderation.admin.scansDecision') }}</th>
            <th class="px-3 py-2">{{ t('moderation.admin.scansMusic') }}</th>
            <th class="px-3 py-2" />
          </tr>
        </thead>
        <tbody class="divide-y divide-white/[0.07]">
          <tr v-for="scan in scans" :key="scan.video_id">
            <td class="max-w-xs px-3 py-2">
              <NuxtLink :to="localePath(`/video/${scan.video_id}`)" class="block truncate text-white hover:underline">{{ scan.title || scan.video_id }}</NuxtLink>
              <span class="text-xs text-zinc-500">{{ scan.channel_name }} · {{ scan.source }}</span>
            </td>
            <td class="px-3 py-2 text-zinc-300">
              {{ scan.status }}<template v-if="scan.skip_reason"> · {{ skipLabel(scan.skip_reason) }}</template>
              <p v-if="scan.error" class="max-w-xs truncate text-xs text-red-300" :title="scan.error">{{ scan.error }}</p>
            </td>
            <td class="px-3 py-2 text-zinc-300">{{ scan.decision }}<span v-if="scan.frames" class="text-xs text-zinc-500"> · {{ scan.frames }} fr</span></td>
            <td class="px-3 py-2 text-zinc-300">{{ scan.music_matches || '' }}</td>
            <td class="px-3 py-2 text-right">
              <button type="button" class="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs transition hover:bg-zinc-700" @click="rescan(scan.video_id)">{{ t('moderation.admin.rescan') }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Cases -->
    <template v-else>
      <div v-if="!loadingCases && cases.length === 0" class="rounded-xl border border-white/[0.07] py-10 text-center text-sm text-zinc-500">{{ t('moderation.admin.empty') }}</div>
      <article v-for="item in cases" :key="item.id" class="rounded-2xl border border-white/[0.07] bg-zinc-950 p-4">
        <div class="flex flex-col gap-4 md:flex-row">
          <NuxtLink v-if="item.video_available" :to="localePath(`/video/${item.video_id}`)" class="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-zinc-800 md:w-56">
            <img v-if="item.video_thumbnail" :src="imageVariantUrl(item.video_thumbnail, 'sm')" alt="" class="h-full w-full object-cover" :class="item.kind === 'warning' && !revealed[item.id] ? 'blur-lg' : ''">
            <button
              v-if="item.kind === 'warning' && !revealed[item.id]"
              type="button"
              class="absolute inset-0 grid place-items-center text-xs font-semibold text-white"
              @click.prevent="revealed[item.id] = true"
            >👁</button>
          </NuxtLink>
          <div v-else class="grid aspect-video w-full shrink-0 place-items-center rounded-lg bg-zinc-900 text-xs text-zinc-500 md:w-56">{{ t('moderation.videoDeleted') }}</div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full border px-2 py-0.5 text-xs font-semibold" :class="moderationStateClass(item.state, item.kind)">
                {{ item.kind === 'music_notice' ? t('moderation.kind.music_notice') : t(`moderation.state.${item.state}`) }}
              </span>
              <span v-if="item.kind === 'warning'" class="text-xs text-zinc-400">{{ t(`moderation.action.${item.action}`) }} · {{ t(`moderation.origin.${item.origin}`) }}</span>
              <span v-if="item.appeal_status !== 'none'" class="text-xs text-amber-300">{{ t('moderation.appeal.title') }}: {{ item.appeal_status }}</span>
            </div>
            <p class="mt-1.5 truncate font-semibold text-white">{{ item.video_title }}</p>
            <p class="text-xs text-zinc-500">{{ t('moderation.admin.channel', { name: item.channel_name }) }} · {{ formatDate(item.created_at) }}</p>

            <!-- Detections -->
            <div v-if="item.kind === 'warning'" class="mt-2 space-y-1.5">
              <div v-for="detection in (item.detections as ContentDetection[])" :key="detection.category" class="text-sm">
                <span class="font-semibold text-zinc-200">{{ t(`moderation.category.${detection.category}`) }}</span>
                <span v-if="detection.max_score" class="text-xs text-zinc-500"> · {{ Math.round(detection.max_score * 100) }}% · {{ detection.flagged_frames }} fr</span>
                <span v-if="detection.whole_video" class="text-xs text-zinc-400"> · {{ t('moderation.wholeVideo') }}</span>
                <div class="mt-1 flex flex-wrap gap-1.5">
                  <NuxtLink
                    v-for="(segment, index) in detection.segments.slice(0, 12)"
                    :key="index"
                    :to="localePath(`/video/${item.video_id}?t=${Math.floor(segment.start)}`)"
                    class="rounded-md border border-white/10 bg-zinc-800 px-2 py-0.5 text-xs tabular-nums text-zinc-200 hover:bg-zinc-700"
                  >{{ formatTimestamp(segment.start) }}–{{ formatTimestamp(segment.end) }}</NuxtLink>
                  <span v-if="detection.segments.length > 12" class="text-xs text-zinc-500">+{{ detection.segments.length - 12 }}</span>
                </div>
              </div>
            </div>
            <ul v-else class="mt-2 space-y-1 text-sm text-zinc-300">
              <li v-for="(music, index) in (item.detections as MusicDetection[])" :key="index">
                {{ music.title }} · {{ music.artist }}
                <span class="text-xs tabular-nums text-zinc-500">({{ formatTimestamp(music.start) }}–{{ formatTimestamp(music.end) }})</span>
              </li>
            </ul>

            <p v-if="item.note" class="mt-2 text-xs text-zinc-400">“{{ item.note }}”</p>

            <!-- Appeal -->
            <div v-if="item.appeal_status === 'pending'" class="mt-3 rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
              <p class="text-xs font-semibold text-amber-200">{{ t('moderation.admin.appealText') }}</p>
              <p class="mt-1 whitespace-pre-line text-sm text-zinc-200">{{ item.appeal_text }}</p>
              <input v-model="drafts[item.id].note" class="mt-2 w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white" :placeholder="t('moderation.admin.responsePlaceholder')">
              <div class="mt-2 flex flex-wrap gap-2">
                <button type="button" class="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-40" :disabled="busy" @click="run(item, () => resolveModerationAppeal(item.id, 'approve', drafts[item.id].note))">{{ t('moderation.admin.approve') }}</button>
                <button type="button" class="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm hover:bg-zinc-700 disabled:opacity-40" :disabled="busy" @click="run(item, () => resolveModerationAppeal(item.id, 'deny', drafts[item.id].note))">{{ t('moderation.admin.deny') }}</button>
              </div>
            </div>

            <!-- Review -->
            <div v-else-if="item.state === 'under_review'" class="mt-3 grid gap-2 rounded-xl border border-white/[0.07] bg-zinc-900/60 p-3">
              <div class="flex flex-wrap gap-3 text-sm">
                <span class="text-xs text-zinc-500">{{ t('moderation.admin.categories') }}</span>
                <label v-for="category in categories" :key="category" class="flex items-center gap-1.5 text-zinc-200">
                  <input v-model="drafts[item.id].categories" type="checkbox" :value="category" class="h-4 w-4 accent-primary-600">
                  {{ t(`moderation.category.${category}`) }}
                </label>
              </div>
              <label class="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
                {{ t('moderation.admin.chooseAction') }}
                <select v-model="drafts[item.id].action" class="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-white">
                  <option v-for="action in issueActions" :key="action" :value="action">{{ t(`moderation.action.${action}`) }}</option>
                </select>
              </label>
              <input v-model="drafts[item.id].note" class="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white" :placeholder="t('moderation.admin.notePlaceholder')">
              <div class="flex flex-wrap gap-2">
                <button type="button" class="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-40" :disabled="busy || !drafts[item.id].categories.length" @click="confirmCase(item)">{{ t('moderation.admin.confirm') }}</button>
                <button type="button" class="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm hover:bg-zinc-700 disabled:opacity-40" :disabled="busy" @click="run(item, () => dismissModerationCase(item.id, drafts[item.id].note))">{{ t('moderation.admin.dismiss') }}</button>
              </div>
            </div>

            <!-- Issued warning -->
            <div v-else-if="item.kind === 'warning' && (item.state === 'active' || item.state === 'expired')" class="mt-3 flex flex-wrap items-center gap-2">
              <template v-if="item.action !== 'deleted'">
                <select v-model="drafts[item.id].action" class="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-sm text-white">
                  <option v-for="action in issueActions" :key="action" :value="action">{{ t(`moderation.action.${action}`) }}</option>
                </select>
                <button type="button" class="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm hover:bg-zinc-700 disabled:opacity-40" :disabled="busy || drafts[item.id].action === item.action" @click="changeAction(item)">{{ t('moderation.admin.changeAction') }}</button>
              </template>
              <input v-model="drafts[item.id].note" class="min-w-[12rem] flex-1 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-sm text-white" :placeholder="t('moderation.admin.notePlaceholder')">
              <button type="button" class="rounded-lg bg-zinc-100 px-3 py-1.5 text-sm font-semibold text-zinc-950 hover:bg-white disabled:opacity-40" :disabled="busy" @click="run(item, () => reverseModerationCase(item.id, drafts[item.id].note))">{{ t('moderation.admin.reverse') }}</button>
            </div>

            <!-- Music notice -->
            <div v-else-if="item.kind === 'music_notice' && item.state === 'active'" class="mt-3">
              <button type="button" class="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm hover:bg-zinc-700 disabled:opacity-40" :disabled="busy" @click="run(item, () => dismissModerationCase(item.id))">{{ t('moderation.admin.dismissNotice') }}</button>
            </div>
          </div>
        </div>
      </article>
    </template>

    <!-- Manual warning -->
    <form class="grid gap-3 rounded-2xl border border-white/[0.07] bg-zinc-950 p-4" @submit.prevent="issueManual">
      <div>
        <p class="font-semibold text-white">{{ t('moderation.admin.manualTitle') }}</p>
        <p class="text-xs text-zinc-500">{{ t('moderation.admin.manualHelp') }}</p>
      </div>
      <input v-model="manual.video" required class="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white" :placeholder="t('moderation.admin.manualVideo')">
      <div class="flex flex-wrap gap-3 text-sm">
        <label v-for="category in categories" :key="category" class="flex items-center gap-1.5 text-zinc-200">
          <input v-model="manual.categories" type="checkbox" :value="category" class="h-4 w-4 accent-primary-600">
          {{ t(`moderation.category.${category}`) }}
        </label>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <select v-model="manual.action" class="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-sm text-white">
          <option v-for="action in issueActions" :key="action" :value="action">{{ t(`moderation.action.${action}`) }}</option>
        </select>
        <input v-model="manual.note" class="min-w-[12rem] flex-1 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-sm text-white" :placeholder="t('moderation.admin.notePlaceholder')">
        <button type="submit" class="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-40" :disabled="busy || !manual.categories.length">{{ t('moderation.admin.manualIssue') }}</button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#i18n'
import {
  backfillModerationScans,
  confirmModerationCase,
  dismissModerationCase,
  getAdminModerationOverview,
  issueManualWarning,
  listAdminModerationCases,
  listAdminModerationScans,
  rescanModerationVideo,
  resolveModerationAppeal,
  reverseModerationCase,
  setModerationCaseAction,
  updateModerationSettings,
  type AdminCaseFilter,
  type AdminModerationOverview,
  type AdminModerationScan,
  type ContentDetection,
  type ModerationAction,
  type ModerationCase,
  type ModerationCategory,
  type ModerationSettings,
  type MusicDetection,
} from '~/app/service/moderation'
import { formatTimestamp, moderationStateClass } from '~/app/utils/moderation'
import { imageVariantUrl } from '~/app/utils/media'

const { t, locale } = useI18n()
const localePath = useLocalePath()

type Filter = AdminCaseFilter | 'scans' | 'settings'
const filterOptions: Filter[] = ['review', 'appeals', 'warnings', 'music', 'all', 'scans', 'settings']
const categories: ModerationCategory[] = ['sexual', 'gore', 'violence']
const issueActions: ModerationAction[] = ['removed', 'age_restricted', 'deleted', 'none']
const autoActions: ModerationAction[] = ['removed', 'age_restricted', 'deleted']

const filter = ref<Filter>('review')
const overview = ref<AdminModerationOverview | null>(null)
const cases = ref<ModerationCase[]>([])
const scans = ref<AdminModerationScan[]>([])
const settingsForm = ref<ModerationSettings | null>(null)
const loadingCases = ref(false)
const busy = ref(false)
const error = ref('')
const message = ref('')
const revealed = reactive<Record<string, boolean>>({})
const drafts = reactive<Record<string, { action: ModerationAction, categories: ModerationCategory[], note: string }>>({})
const manual = reactive({ video: '', categories: [] as ModerationCategory[], action: 'removed' as ModerationAction, note: '' })

const formatDate = (value?: string) => {
  if (!value) return ''
  try {
    return new Date(value).toLocaleString(locale.value === 'es' ? 'es-MX' : 'en-US')
  } catch {
    return value
  }
}

const skipLabel = (reason: string) => {
  const key = `moderation.admin.skip.${reason}`
  const label = t(key)
  return label === key ? reason : label
}

const apiError = (err: any) => err?.response?.data?.error || t('moderation.admin.failed')

const loadOverview = async () => {
  try {
    overview.value = await getAdminModerationOverview()
    if (!settingsForm.value) settingsForm.value = JSON.parse(JSON.stringify(overview.value.settings))
  } catch (err) {
    error.value = apiError(err)
  }
}

const loadList = async () => {
  if (filter.value === 'settings') return
  if (filter.value === 'scans') {
    scans.value = await listAdminModerationScans().catch(() => [])
    return
  }
  loadingCases.value = true
  try {
    cases.value = await listAdminModerationCases(filter.value)
    for (const item of cases.value) {
      drafts[item.id] = {
        action: item.state === 'under_review' ? 'removed' : (item.action === 'held' ? 'removed' : item.action),
        categories: [...item.categories],
        note: '',
      }
    }
  } catch (err) {
    error.value = apiError(err)
  } finally {
    loadingCases.value = false
  }
}

const refreshAll = async () => {
  error.value = ''
  await Promise.all([loadOverview(), loadList()])
}

watch(filter, () => {
  message.value = ''
  loadList()
})

const run = async (item: ModerationCase | null, action: () => Promise<unknown>) => {
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    await action()
    message.value = t('moderation.admin.done')
    await refreshAll()
  } catch (err) {
    error.value = apiError(err)
  } finally {
    busy.value = false
  }
}

const confirmCase = (item: ModerationCase) => {
  const draft = drafts[item.id]
  if (draft.action === 'deleted' && !window.confirm(t('moderation.admin.confirmDelete'))) return
  run(item, () => confirmModerationCase(item.id, draft.action, draft.categories, draft.note))
}

const changeAction = (item: ModerationCase) => {
  const draft = drafts[item.id]
  if (draft.action === 'deleted' && !window.confirm(t('moderation.admin.confirmDelete'))) return
  run(item, () => setModerationCaseAction(item.id, draft.action))
}

const videoIdFrom = (value: string) => {
  const trimmed = value.trim()
  const match = trimmed.match(/\/(?:video|geels)\/([0-9a-f-]{36})/i)
  return match ? match[1] : trimmed
}

const issueManual = () => {
  if (manual.action === 'deleted' && !window.confirm(t('moderation.admin.confirmDelete'))) return
  run(null, async () => {
    await issueManualWarning(videoIdFrom(manual.video), manual.categories, manual.action, manual.note)
    manual.video = ''
    manual.note = ''
    manual.categories = []
  })
}

const rescan = (videoId: string) => run(null, async () => {
  await rescanModerationVideo(videoId)
})

const backfill = async () => {
  if (!window.confirm(t('moderation.admin.backfillConfirm'))) return
  busy.value = true
  try {
    const result = await backfillModerationScans()
    message.value = t('moderation.admin.backfillQueued', { count: result.queued })
    await loadOverview()
  } catch (err) {
    error.value = apiError(err)
  } finally {
    busy.value = false
  }
}

const saveSettings = async () => {
  if (!settingsForm.value) return
  busy.value = true
  error.value = ''
  try {
    settingsForm.value = await updateModerationSettings(settingsForm.value)
    message.value = t('moderation.admin.done')
    await loadOverview()
  } catch (err) {
    error.value = apiError(err)
  } finally {
    busy.value = false
  }
}

onMounted(refreshAll)
</script>
