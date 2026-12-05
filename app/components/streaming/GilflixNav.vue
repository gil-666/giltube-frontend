<template>
  <nav class="gilflix-nav" :aria-label="t('gilflix.title')">
    <NuxtLink :to="localePath('/gilflix')" class="gilflix-brand">GilFlix</NuxtLink>
    <div class="gilflix-tabs">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="localePath(tab.to)"
        class="gilflix-tab"
        :class="{ 'is-active': tab.active }"
        :aria-current="tab.active ? 'page' : undefined"
      >
        {{ tab.label }}
      </NuxtLink>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#i18n'

const route = useRoute()
const localePath = useLocalePath()
const { t } = useI18n()

const section = computed(() => {
  const path = (route.path || '/').replace(/^\/[a-z]{2}(?=\/|$)/, '').replace(/\/+$/, '')
  if (path === '/gilflix/movies') return 'movies'
  if (path === '/gilflix/series') return 'series'
  return 'all'
})

const tabs = computed(() => [
  { to: '/gilflix', label: t('gilflix.tabs.all'), active: section.value === 'all' },
  { to: '/gilflix/movies', label: t('gilflix.tabs.movies'), active: section.value === 'movies' },
  { to: '/gilflix/series', label: t('gilflix.tabs.series'), active: section.value === 'series' },
])
</script>

<style scoped>
.gilflix-nav {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 1.75rem;
  padding: 1.25rem clamp(1rem, 3vw, 2rem);
  pointer-events: none;
}

.gilflix-nav > * {
  pointer-events: auto;
}

.gilflix-brand {
  color: rgb(var(--gt-primary-500));
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  text-shadow: 0 2px 12px rgb(0 0 0 / 0.55);
}

.gilflix-tabs {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.gilflix-tabs::-webkit-scrollbar {
  display: none;
}

.gilflix-tab {
  flex-shrink: 0;
  border-radius: 999px;
  padding: 0.375rem 0.875rem;
  color: rgb(var(--gt-zinc-300));
  font-size: 0.875rem;
  font-weight: 500;
  text-shadow: 0 1px 8px rgb(0 0 0 / 0.6);
  transition: background-color 160ms ease, color 160ms ease;
}

.gilflix-tab:hover {
  color: white;
}

.gilflix-tab.is-active {
  background: rgb(255 255 255 / 0.14);
  color: white;
  font-weight: 600;
  backdrop-filter: blur(8px);
}

@media (min-width: 640px) {
  .gilflix-nav {
    padding-left: 2.5rem;
    padding-right: 2.5rem;
  }
}

@media (min-width: 1024px) {
  .gilflix-nav {
    padding-left: 3.5rem;
    padding-right: 3.5rem;
  }
}
</style>
