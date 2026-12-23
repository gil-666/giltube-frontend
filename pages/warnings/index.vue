<template>
  <div class="min-h-screen bg-zinc-950 px-4 py-8 text-white md:px-8">
    <div class="mx-auto max-w-4xl">
      <h1 class="text-2xl font-semibold tracking-tight">{{ t('moderation.title') }}</h1>
      <p class="mt-1 text-sm text-zinc-400">{{ t('moderation.subtitle') }}</p>

      <div v-if="loading" class="py-12 text-center text-zinc-400">{{ t('moderation.loading') }}</div>
      <p v-else-if="error" class="mt-6 rounded-lg border border-red-500/30 bg-red-950/40 p-3 text-sm text-red-200" role="alert">{{ error }}</p>

      <template v-else-if="overview">
        <!-- Warning counts per channel -->
        <div class="mt-6 grid gap-3 sm:grid-cols-2">
          <div
            v-for="channel in overview.channels"
            :key="channel.id"
            class="rounded-xl border p-4"
            :class="channel.status === 'banned' ? 'border-red-500/40 bg-red-950/30' : 'border-white/[0.07] bg-zinc-900'"
          >
            <div class="flex items-center justify-between gap-3">
              <p class="truncate font-semibold">{{ channel.name }}</p>
              <span
                class="shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold"
                :class="channel.status === 'banned' ? 'border-red-400/40 bg-red-500/15 text-red-200' : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'"
              >
                {{ channel.status === 'banned' ? t('moderation.channelBanned') : t('moderation.channelGood') }}
              </span>
            </div>
            <div class="mt-3 flex gap-1.5" :aria-label="t('moderation.strikes', { count: channel.active_strikes, max: overview.strikes_to_ban })">
              <span
                v-for="n in overview.strikes_to_ban"
                :key="n"
                class="h-2 flex-1 rounded-full"
                :class="n <= channel.active_strikes ? 'bg-red-500' : 'bg-white/10'"
              />
            </div>
            <p class="mt-2 text-xs text-zinc-400">{{ t('moderation.strikes', { count: channel.active_strikes, max: overview.strikes_to_ban }) }}</p>
          </div>
        </div>
        <p class="mt-3 text-xs text-zinc-500">{{ t('moderation.strikesExplainer', { days: overview.strike_days, max: overview.strikes_to_ban }) }}</p>

        <div v-if="overview.cases.length === 0" class="mt-6 rounded-lg border border-white/[0.07] py-12 text-center text-zinc-500">
          {{ t('moderation.empty') }}
        </div>
        <ul v-else class="mt-6 space-y-3">
          <li v-for="item in overview.cases" :key="item.id">
            <NuxtLink
              :to="localePath(`/warnings/${item.id}`)"
              class="flex gap-4 rounded-xl border border-white/[0.07] bg-zinc-900/60 p-3 transition hover:bg-white/[0.04]"
            >
              <div class="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-zinc-800 sm:w-44">
                <img
                  v-if="item.video_thumbnail && item.video_available"
                  :src="imageVariantUrl(item.video_thumbnail, 'sm')"
                  alt=""
                  class="h-full w-full object-cover"
                  :class="item.kind === 'warning' ? 'blur-md' : ''"
                >
                <span class="absolute inset-0 grid place-items-center text-2xl" aria-hidden="true">{{ item.kind === 'warning' ? '⚠' : '♪' }}</span>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-full border px-2 py-0.5 text-xs font-semibold" :class="moderationStateClass(item.state, item.kind)">
                    {{ item.kind === 'music_notice' ? t('moderation.kind.music_notice') : t(`moderation.state.${item.state}`) }}
                  </span>
                  <span v-if="item.appeal_status === 'pending'" class="text-xs text-amber-300">{{ t('moderation.appeal.pending') }}</span>
                </div>
                <p class="mt-1.5 truncate font-semibold">{{ item.video_title }}</p>
                <p class="mt-0.5 text-sm text-zinc-400">
                  <template v-if="item.kind === 'warning'">{{ item.categories.map(c => t(`moderation.category.${c}`)).join(' · ') }}</template>
                  <template v-else>{{ musicTitles(item) }}</template>
                </p>
                <p class="mt-1 text-xs text-zinc-500">
                  {{ item.channel_name }} · {{ formatDate(item.issued_at || item.created_at) }}
                  <template v-if="item.kind === 'warning' && item.state === 'active' && item.expires_at"> · {{ t('moderation.expires', { date: formatDate(item.expires_at) }) }}</template>
                </p>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#i18n'
import { getModerationOverview, type ModerationCase, type ModerationOverview, type MusicDetection } from '~/app/service/moderation'
import { moderationStateClass } from '~/app/utils/moderation'
import { imageVariantUrl } from '~/app/utils/media'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const router = useRouter()

useHead(() => ({ title: `${t('moderation.title')} - GilTube` }))

const overview = ref<ModerationOverview | null>(null)
const loading = ref(true)
const error = ref('')

const formatDate = (value?: string) => {
  if (!value) return ''
  try {
    return new Date(value).toLocaleDateString(locale.value === 'es' ? 'es-MX' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return value
  }
}

const musicTitles = (item: ModerationCase) => {
  const seen = new Set<string>()
  return (item.detections as MusicDetection[])
    .filter(d => !seen.has(d.track_id) && seen.add(d.track_id))
    .map(d => `${d.title} · ${d.artist}`)
    .join(', ')
}

onMounted(async () => {
  if (!localStorage.getItem('user_id')) {
    router.push(localePath('/login'))
    return
  }
  try {
    overview.value = await getModerationOverview()
  } catch {
    error.value = t('moderation.loadFailed')
  } finally {
    loading.value = false
  }
})
</script>
