<template>
  <StreamingMoviesCategory :initial-movie="ssrMovieMeta" />
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import StreamingMoviesCategory from '~/app/components/streaming/StreamingMoviesCategory.vue'
import { getMovie } from '~/app/service/movies'
import { resolveMediaUrl } from '~/app/utils/media'
import { useMetaTags } from '~/app/composables/useMetaTags'

const route = useRoute()
const { t } = useI18n()

const normalizeMovieDetail = (data) => {
  if (!data) return null
  return data.movie || data
}

const { data: ssrMovieMeta } = await useAsyncData(
  `gilflix-movie-social-${route.query.movie_id || 'none'}`,
  async () => {
    // Only needed for SSR social meta; on client navigation the streaming
    // component fetches the detail itself without blocking the route change.
    if (import.meta.client) return null
    const movieId = typeof route.query.movie_id === 'string' ? route.query.movie_id : ''
    if (!movieId) return null
    try {
      return normalizeMovieDetail(await getMovie(movieId))
    } catch {
      return null
    }
  },
  { default: () => null, lazy: true }
)

const movie = ssrMovieMeta.value
useMetaTags(movie?.title
  ? {
      title: `${movie.title} - ${t('moviesCategory.title')} - GilTube`,
      description: movie.synopsis || t('moviesCategory.synopsisFallback'),
      image: resolveMediaUrl(movie.backdrop_url || movie.poster_url || movie.video?.thumbnail_url || '/videos/placeholder-thumbnail.jpg'),
      url: route.fullPath,
      type: 'video.movie',
      twitterCard: 'summary_large_image',
    }
  : {
      title: `${t('moviesCategory.title')} - GilTube`,
      description: t('moviesCategory.metaDescription'),
      url: route.fullPath,
      type: 'website',
      twitterCard: 'summary_large_image',
    })
</script>
