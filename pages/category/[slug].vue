<template>
  <main class="flex-1">
    <div class="p-6">
      <h1 class="mb-6 text-2xl font-semibold tracking-tight">{{ categoryName }}</h1>

      <div class="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <div v-for="video in videos" :key="video.id">
          <NuxtLink :to="localePath(`/video/${video.id}`)">
            <div class="gt-media relative aspect-video overflow-hidden rounded-xl bg-zinc-800 ring-1 ring-white/[0.06]">
              <img class="h-full w-full object-cover" v-bind="responsiveImage(getThumbnailUrl(video), '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw')" :alt="video.title" loading="lazy" decoding="async" />
              <span v-if="isVideo8K(video.width) || isVideo4K(video.width)" class="absolute right-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white backdrop-blur">{{ isVideo8K(video.width) ? '8K' : '4K' }}</span>
              <span v-if="formatVideoDuration(video.duration_seconds)" class="gt-media absolute bottom-2 right-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-100">{{ formatVideoDuration(video.duration_seconds) }}</span>
              <div v-if="videoProgressPercent(video.id) > 0" class="absolute inset-x-0 bottom-0 h-1 bg-black/55">
                <div class="h-full bg-primary-600" :style="{ width: `${videoProgressPercent(video.id)}%` }" />
              </div>
            </div>
          </NuxtLink>
          <div class="mt-3 flex gap-3">
            <AvatarFallback
              :src="video.channel?.avatar_url"
              :name="video.channel?.name || 'Channel'"
              class="h-9 w-9 text-xs"
            />
            <div class="min-w-0">
              <NuxtLink :to="localePath(`/video/${video.id}`)">
                <h3 class="line-clamp-2 text-sm font-semibold leading-snug">{{ video.title }}</h3>
              </NuxtLink>
              <NuxtLink :to="localePath(`/channel/${video.channel.id}`)" class="flex items-center gap-1 text-xs text-zinc-400 transition hover:text-white">
                {{ video.channel.name }}
                <VerifiedBadge :verified="video.channel?.verified || false" size="sm" />
              </NuxtLink>
              <p class="text-xs text-zinc-400">{{ t('channelPage.videoStats', { views: formatViews(video.views), time: getTimeAgo(video.created_at) }) }}</p>
            </div>
          </div>
        </div>
      </div>

      <div ref="sentinelElement" class="mt-10 h-1" />

      <div v-if="isLoading" class="mt-8 flex justify-center">
        <div class="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-white/70" />
      </div>

      <div v-if="!hasMore && videos.length > 0" class="mt-8 text-center text-zinc-400">
        <p>{{ t('categoryPage.noMoreVideos') }}</p>
      </div>
    </div>
  </main>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import AvatarFallback from '~/app/components/AvatarFallback.vue'
import { formatVideoDuration, getTimeAgo } from '~/app/utils/time'
import { formatViews } from '~/app/utils/format'
import { isVideo4K, isVideo8K, resolveMediaUrl, responsiveImage } from '~/app/utils/media'
import { useMetaTags } from '~/app/composables/useMetaTags'
import VerifiedBadge from '~/app/components/VerifiedBadge.vue'
import { getWatchProgressMap } from '~/app/service/videos'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#i18n'

// Movies and series moved into GilFlix; keep old links (and the backend's
// featured-item target URLs) working.
definePageMeta({
  middleware: [(to) => {
    const slug = String(to.params.slug || '')
    if (slug !== 'movies' && slug !== 'series') return
    const localePrefix = /^\/es(?:\/|$)/.test(to.path) ? '/es' : ''
    return navigateTo({ path: `${localePrefix}/gilflix/${slug}`, query: to.query, hash: to.hash }, { replace: true, redirectCode: 301 })
  }],
})

const route = useRoute()
const { t } = useI18n()
const localePath = useLocalePath()

const videos = ref([])
const categoryName = ref('')
const categoryDescription = ref('')
const currentPage = ref(0)
const pageSize = 12
const hasMore = ref(true)
const isLoading = ref(false)
const sentinelElement = ref(null)
const videoProgressById = ref({})
let intersectionObserver = null

const withBaseUrl = (url) => {
  return resolveMediaUrl(url)
}

const getThumbnailUrl = (video) => withBaseUrl(video?.thumbnail_url || '/videos/placeholder-thumbnail.jpg')

const watchProgressPercent = (progress) => {
  const position = Number(progress?.position_seconds || 0)
  const duration = Number(progress?.duration_seconds || 0)
  if (progress?.completed || !Number.isFinite(position) || !Number.isFinite(duration) || duration <= 0) return 0
  if (position <= 5 || position / duration >= 0.9) return 0
  return Math.min(100, Math.max(0, (position / duration) * 100))
}

const videoProgressPercent = (videoId) => watchProgressPercent(videoProgressById.value[videoId])

const loadProgressForVideos = async (videoIds) => {
  const userId = typeof window !== 'undefined' ? localStorage.getItem('user_id') : ''
  const missingIds = [...new Set((videoIds || []).filter((id) => id && !videoProgressById.value[id]))]
  if (!userId || !missingIds.length) return
  try {
    const data = await getWatchProgressMap(missingIds)
    videoProgressById.value = {
      ...videoProgressById.value,
      ...(data?.progress || {}),
    }
  } catch (err) {
    console.error('Failed to load watch progress:', err)
  }
}

const updateMetaTags = () => {
  const name = categoryName.value || String(route.params.slug || '')
  useMetaTags({
    title: `${name} ${t('categoryPage.metaTitleSuffix')}`,
    description: categoryDescription.value || t('categoryPage.metaDescription', { name }),
    url: route.fullPath,
  })
}

updateMetaTags()

const loadMoreVideos = async () => {
  if (isLoading.value || !hasMore.value) return
  isLoading.value = true

  try {
    const offset = currentPage.value * pageSize
    const response = await fetch(`/api/v1/categories/${route.params.slug}/videos?limit=${pageSize}&offset=${offset}`)
    if (response.ok) {
      const newVideos = await response.json()
      if (newVideos.length < pageSize) hasMore.value = false
      videos.value = [...videos.value, ...newVideos]
      await loadProgressForVideos(newVideos.map((video) => video.id))
      currentPage.value += 1
    }
  } catch (err) {
    console.error('Failed to load videos:', err)
  } finally {
    isLoading.value = false
  }
}

const resetPagination = () => {
  videos.value = []
  videoProgressById.value = {}
  currentPage.value = 0
  hasMore.value = true
  isLoading.value = false
}

const setupIntersectionObserver = () => {
  if (intersectionObserver) intersectionObserver.disconnect()
  if (!sentinelElement.value) return

  intersectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && hasMore.value && !isLoading.value) {
        loadMoreVideos()
      }
    })
  }, { rootMargin: '100px' })

  intersectionObserver.observe(sentinelElement.value)
}

const loadCategoryMetadata = () => {
  const storedCategories = localStorage.getItem('categories')
  if (storedCategories) {
    try {
      const categories = JSON.parse(storedCategories)
      const category = categories.find((candidate) => candidate.slug === route.params.slug)
      if (category) {
        categoryName.value = category.name
        categoryDescription.value = category.description
      }
    } catch (err) {
      console.error('Failed to parse categories:', err)
    }
  }

  if (!categoryName.value) {
    // Categories are cached by the shell; before that, show a readable slug.
    categoryName.value = String(route.params.slug || '')
      .split('-')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }
}

onMounted(async () => {
  resetPagination()
  loadCategoryMetadata()
  updateMetaTags()
  await loadMoreVideos()
  await nextTick()
  setupIntersectionObserver()
})

watch(() => route.params.slug, async () => {
  if (intersectionObserver) intersectionObserver.disconnect()
  resetPagination()
  loadCategoryMetadata()
  updateMetaTags()
  await loadMoreVideos()
  await nextTick()
  setupIntersectionObserver()
})

onUnmounted(() => {
  if (intersectionObserver) intersectionObserver.disconnect()
})
</script>
