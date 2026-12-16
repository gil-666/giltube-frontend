<template>
  <div>
    <WrappedStory v-if="data" :data="data" :preview-note="previewNote" @close="close" />

    <div v-else class="wrapped-gate" :style="{ background: WRAPPED_COLORS.ink, color: WRAPPED_COLORS.paper, fontFamily: WRAPPED_FONT.family }">
      <div class="wrapped-gate-card">
        <p class="wrapped-gate-mark">GilTube <b :style="{ color: WRAPPED_COLORS.pink }">{{ t('wrapped.brand') }}</b> {{ year }}</p>
        <template v-if="state === 'loading'">
          <span class="wrapped-gate-spinner" :style="{ borderColor: WRAPPED_COLORS.pink, borderTopColor: 'transparent' }" />
          <p class="wrapped-gate-body">{{ t('wrapped.loading') }}</p>
        </template>
        <template v-else-if="state === 'signed_out'">
          <h1 class="wrapped-gate-title">{{ t('wrapped.signInTitle') }}</h1>
          <p class="wrapped-gate-body">{{ t('wrapped.signInBody') }}</p>
          <NuxtLink :to="localePath(`/login?redirect=${encodeURIComponent(route.fullPath)}`)" class="wrapped-gate-btn" :style="{ background: WRAPPED_COLORS.pink, color: WRAPPED_COLORS.ink }">{{ t('wrapped.signIn') }}</NuxtLink>
        </template>
        <template v-else-if="state === 'soon'">
          <h1 class="wrapped-gate-title">{{ t('wrapped.closedSoonTitle', { year }) }}</h1>
          <p class="wrapped-gate-body">{{ t('wrapped.closedSoonBody', { date: formatDate(startsAt) }) }}</p>
          <NuxtLink :to="localePath('/')" class="wrapped-gate-btn" :style="{ background: WRAPPED_COLORS.pink, color: WRAPPED_COLORS.ink }">{{ t('wrapped.backHome') }}</NuxtLink>
        </template>
        <template v-else-if="state === 'over'">
          <h1 class="wrapped-gate-title">{{ t('wrapped.closedOverTitle', { year }) }}</h1>
          <p class="wrapped-gate-body">{{ t('wrapped.closedOverBody') }}</p>
          <NuxtLink :to="localePath('/')" class="wrapped-gate-btn" :style="{ background: WRAPPED_COLORS.pink, color: WRAPPED_COLORS.ink }">{{ t('wrapped.backHome') }}</NuxtLink>
        </template>
        <template v-else>
          <p class="wrapped-gate-body">{{ t('wrapped.error') }}</p>
          <button type="button" class="wrapped-gate-btn" :style="{ background: WRAPPED_COLORS.pink, color: WRAPPED_COLORS.ink }" @click="load">{{ t('wrapped.retry') }}</button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import WrappedStory from '~/app/components/wrapped/WrappedStory.vue'
import { getWrapped, getWrappedStatus, type WrappedData } from '~/app/service/wrapped'
import { WRAPPED_COLORS, WRAPPED_FONT } from '~/app/utils/wrapped'

definePageMeta({ layout: 'blank' })

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()

const year = ref(2026)
const data = ref<WrappedData | null>(null)
const state = ref<'loading' | 'signed_out' | 'soon' | 'over' | 'error'>('loading')
const startsAt = ref('')

useHead(() => ({ title: t('wrapped.title', { year: year.value }) }))

const formatDate = (value: string) => value
  ? new Intl.DateTimeFormat(locale.value === 'es' ? 'es-MX' : 'en-US', { dateStyle: 'long', timeZone: 'America/Mexico_City' }).format(new Date(value))
  : ''

const previewNote = computed(() => {
  if (!data.value?.preview) return ''
  const viewing = typeof route.query.user === 'string' && route.query.user
  return viewing
    ? `${t('wrapped.previewOf', { name: data.value.user.name })} · ${t('wrapped.previewBadge', { date: formatDate(data.value.starts_at) })}`
    : t('wrapped.previewBadge', { date: formatDate(data.value.starts_at) })
})

const load = async () => {
  state.value = 'loading'
  data.value = null
  try {
    const status = await getWrappedStatus()
    if (!status) {
      state.value = 'over'
      return
    }
    year.value = status.year
    startsAt.value = status.starts_at
    if (!localStorage.getItem('session_token') && !localStorage.getItem('user_id')) {
      state.value = 'signed_out'
      return
    }
    if (!status.open && !status.preview) {
      state.value = new Date(status.starts_at).getTime() > Date.now() ? 'soon' : 'over'
      return
    }
    data.value = await getWrapped(status.year, {
      lang: locale.value === 'es' ? 'es' : undefined,
      user: typeof route.query.user === 'string' ? route.query.user : undefined,
    })
  } catch (err: any) {
    const status = err?.response?.status
    const body = err?.response?.data
    if (status === 401) state.value = 'signed_out'
    else if (status === 403 && body?.code === 'wrapped_closed') {
      startsAt.value = body.starts_at || startsAt.value
      state.value = new Date(body.starts_at).getTime() > Date.now() ? 'soon' : 'over'
    } else state.value = 'error'
  }
}

const close = () => {
  if (window.history.length > 1) router.back()
  else router.push(localePath('/'))
}

onMounted(load)
</script>

<style scoped>
.wrapped-gate { position: fixed; inset: 0; display: grid; place-items: center; padding: 24px; }
.wrapped-gate-card { width: min(420px, 100%); display: flex; flex-direction: column; align-items: flex-start; gap: 18px; }
.wrapped-gate-mark { font-size: 18px; font-weight: 800; }
.wrapped-gate-title { font-size: 40px; font-weight: 900; line-height: 1; letter-spacing: -0.03em; }
.wrapped-gate-body { font-size: 17px; font-weight: 500; opacity: 0.85; line-height: 1.4; }
.wrapped-gate-btn { display: inline-block; padding: 12px 22px; border-radius: 99px; font-weight: 800; font-size: 16px; cursor: pointer; }
.wrapped-gate-spinner { width: 34px; height: 34px; border-radius: 50%; border-width: 4px; border-style: solid; animation: wrapped-spin 0.9s linear infinite; }
@keyframes wrapped-spin { to { transform: rotate(360deg); } }
</style>
