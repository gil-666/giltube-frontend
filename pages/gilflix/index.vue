<template>
  <div>
    <StreamingCategory
      :title="t('gilflix.title')"
      :eyebrow="t('gilflix.featured')"
      :details-label="t('gilflix.details')"
      :empty-message="t('gilflix.empty')"
      :loading="loading"
      :error="error"
      :groups="groups"
      :featured-item="featuredItem"
      :featured-items="featuredItems"
      :active-featured-index="activeFeaturedIndex"
      @open="openItem"
      @feature="setFeaturedIndex"
    >
      <template #nav>
        <GilflixNav />
      </template>
    </StreamingCategory>

    <!-- Detail panels (and their deep links, ?movie_id= / ?series_id=) come
         from the same components the Movies and Series tabs use. -->
    <StreamingMoviesCategory ref="moviesRef" modal-only />
    <StreamingSeriesCategory ref="seriesRef" modal-only />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import StreamingCategory from '~/app/components/streaming/StreamingCategory.vue'
import StreamingMoviesCategory from '~/app/components/streaming/StreamingMoviesCategory.vue'
import StreamingSeriesCategory from '~/app/components/streaming/StreamingSeriesCategory.vue'
import GilflixNav from '~/app/components/streaming/GilflixNav.vue'
import { useGilflixMetaTags } from '~/app/composables/useGilflixMetaTags'

const route = useRoute()
const { t } = useI18n()

const moviesRef = ref(null)
const seriesRef = ref(null)
const activeFeaturedIndex = ref(0)
let featuredTimer = null

useGilflixMetaTags(t, route.fullPath)

const movies = computed(() => (moviesRef.value?.displayMovies || []).map((item) => ({ ...item, kind: 'movie' })))
const series = computed(() => (seriesRef.value?.displaySeries || []).filter(Boolean).map((item) => ({ ...item, kind: 'series' })))

const loading = computed(() => !moviesRef.value || !seriesRef.value || (
  (moviesRef.value.loading && !movies.value.length) || (seriesRef.value.loading && !series.value.length)
))
// Only fail the page when neither catalog loaded; one empty half is fine.
const error = computed(() => (!movies.value.length && !series.value.length && (moviesRef.value?.error || seriesRef.value?.error)) || '')

// Alternate the two catalogs' picks so the hero shows both.
const featuredItems = computed(() => {
  const moviePicks = (moviesRef.value?.featuredItems || []).map((item) => ({ ...item, kind: 'movie' }))
  const seriesPicks = (seriesRef.value?.featuredItems || []).map((item) => ({ ...item, kind: 'series' }))
  const picks = []
  for (let index = 0; index < Math.max(moviePicks.length, seriesPicks.length); index += 1) {
    if (moviePicks[index]) picks.push(moviePicks[index])
    if (seriesPicks[index]) picks.push(seriesPicks[index])
  }
  return picks.slice(0, 6)
})
const featuredItem = computed(() => featuredItems.value[activeFeaturedIndex.value] || featuredItems.value[0] || null)

const groups = computed(() => {
  const rows = []
  const inProgress = movies.value.filter((item) => item.progressPercent > 0)
  if (inProgress.length) rows.push({ genre: t('gilflix.rows.continueWatching'), items: inProgress })
  if (movies.value.length) rows.push({ genre: t('gilflix.rows.movies'), items: movies.value })
  if (series.value.length) rows.push({ genre: t('gilflix.rows.series'), items: series.value })

  // Genre rows mix both catalogs; series use the server's genre grouping.
  const byGenre = new Map()
  const add = (genre, item) => {
    if (!genre) return
    if (!byGenre.has(genre)) byGenre.set(genre, new Map())
    byGenre.get(genre).set(`${item.kind}:${item.id}`, item)
  }
  for (const movie of movies.value) add(movie.genre, movie)
  const seriesById = new Map(series.value.map((item) => [item.id, item]))
  for (const group of seriesRef.value?.displayGroups || []) {
    for (const item of group.items || []) {
      const display = item && seriesById.get(item.id)
      if (display) add(group.genre, display)
    }
  }
  const taken = new Set(rows.map((row) => row.genre))
  for (const [genre, items] of byGenre) {
    if (!taken.has(genre)) rows.push({ genre, items: [...items.values()] })
  }
  return rows
})

const openItem = (item) => {
  if (!item) return
  if (item.kind === 'series') seriesRef.value?.open(item)
  else moviesRef.value?.open(item)
}

const stopFeaturedTimer = () => {
  if (featuredTimer) clearInterval(featuredTimer)
  featuredTimer = null
}

const startFeaturedTimer = () => {
  stopFeaturedTimer()
  if (featuredItems.value.length <= 1) return
  featuredTimer = setInterval(() => {
    activeFeaturedIndex.value = (activeFeaturedIndex.value + 1) % featuredItems.value.length
  }, 7000)
}

const setFeaturedIndex = (index) => {
  activeFeaturedIndex.value = Math.max(0, Math.min(index, featuredItems.value.length - 1))
  startFeaturedTimer()
}

watch(() => featuredItems.value.length, (length) => {
  if (activeFeaturedIndex.value >= length) activeFeaturedIndex.value = 0
  startFeaturedTimer()
})

onMounted(startFeaturedTimer)
onUnmounted(stopFeaturedTimer)
</script>
