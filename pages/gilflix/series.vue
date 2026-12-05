<template>
  <StreamingSeriesCategory :initial-series="ssrSeriesMeta" />
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import StreamingSeriesCategory from '~/app/components/streaming/StreamingSeriesCategory.vue'
import { getSeries } from '~/app/service/series'
import { resolveMediaUrl } from '~/app/utils/media'
import { useMetaTags } from '~/app/composables/useMetaTags'

const route = useRoute()
const { t } = useI18n()

const normalizeSeriesDetail = (data) => {
  if (!data) return null
  if (!data.series) return data
  return { ...data.series, episodes: data.episodes || data.series.episodes || [] }
}

const seriesImage = (series) => {
  const url = series?.backdrop_url || series?.poster_url
    || (series?.first_episode || series?.episodes?.[0])?.video?.thumbnail_url
  return url ? resolveMediaUrl(url) : undefined
}

const { data: ssrSeriesMeta } = await useAsyncData(
  `gilflix-series-social-${route.query.series_id || 'none'}`,
  async () => {
    // Only needed for SSR social meta; on client navigation the streaming
    // component fetches the detail itself without blocking the route change.
    if (import.meta.client) return null
    const seriesId = typeof route.query.series_id === 'string' ? route.query.series_id : ''
    if (!seriesId) return null
    try {
      return normalizeSeriesDetail(await getSeries(seriesId))
    } catch {
      return null
    }
  },
  { default: () => null, lazy: true }
)

const series = ssrSeriesMeta.value
useMetaTags(series?.title
  ? {
      title: `${series.title} - ${t('seriesCategory.title')} - GilTube`,
      description: series.synopsis || t('seriesCategory.synopsisFallback'),
      image: seriesImage(series),
      url: route.fullPath,
      type: 'video.tv_show',
      twitterCard: 'summary_large_image',
    }
  : {
      title: `${t('seriesCategory.title')} - GilTube`,
      description: t('seriesCategory.metaDescription'),
      url: route.fullPath,
      type: 'website',
      twitterCard: 'summary_large_image',
    })
</script>
