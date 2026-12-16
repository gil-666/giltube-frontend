<template>
  <section class="space-y-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="text-2xl font-bold text-white">GilTube Wrapped {{ launch?.year || '' }}</h2>
        <p class="mt-1 max-w-2xl text-sm text-zinc-400">
          Switch Wrapped on and set its window. The news post (with a push to everyone) and the home banner go out
          together at the start time and come down at the end. Admins can always preview.
        </p>
      </div>
      <span v-if="launch" class="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide" :class="stateClass">{{ stateLabel }}</span>
    </div>

    <p v-if="error" class="rounded-lg border border-red-500/30 bg-red-950/40 p-3 text-sm text-red-200">{{ error }}</p>
    <p v-if="message" class="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3 text-sm text-emerald-200">{{ message }}</p>
    <p v-if="loading" class="text-sm text-zinc-400">Loading…</p>

    <template v-if="launch">
      <!-- Switch and window -->
      <div class="grid gap-5 rounded-2xl border border-white/[0.07] bg-zinc-950 p-5 lg:grid-cols-2">
        <div class="space-y-4">
          <label class="flex items-center gap-3 text-base font-semibold text-white">
            <input v-model="form.enabled" type="checkbox" class="h-5 w-5 accent-red-600" />
            Wrapped is on
          </label>
          <p class="-mt-2 text-xs text-zinc-500">Off: nobody but admins can open it, whatever the dates say, and nothing is announced.</p>

          <div class="grid gap-3 sm:grid-cols-2">
            <label class="grid gap-1.5 text-sm font-semibold text-zinc-300">
              Opens
              <input v-model="form.starts" type="datetime-local" class="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-white" />
            </label>
            <label class="grid gap-1.5 text-sm font-semibold text-zinc-300">
              Closes
              <input v-model="form.ends" type="datetime-local" class="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-white" />
            </label>
          </div>
          <p class="-mt-1 text-xs text-zinc-500">Mexico City time (UTC−6). It closes at the "Closes" moment: Jan 16 00:00 means the last day is Jan 15.</p>
        </div>

        <div class="space-y-4">
          <label class="flex items-start gap-3 text-sm text-zinc-200">
            <input v-model="form.announce" type="checkbox" class="mt-0.5 h-4 w-4 accent-red-600" />
            <span>
              <span class="font-semibold text-white">Announce it</span>: news panel when the site or app opens, plus a push notification to every user, sent once at the start time.
              <span v-if="launch.news?.notified_at" class="mt-1 block text-xs text-emerald-300">Push sent {{ formatDate(launch.news.notified_at) }}. It won't be sent again.</span>
            </span>
          </label>
          <label class="flex items-start gap-3 text-sm text-zinc-200">
            <input v-model="form.banner" type="checkbox" class="mt-0.5 h-4 w-4 accent-red-600" />
            <span>
              <span class="font-semibold text-white">Home banner</span> at the top of the home page, web and app.
              <span v-if="launch.promotion && (launch.promotion.impressions || launch.promotion.clicks)" class="mt-1 block text-xs text-zinc-400">
                {{ launch.promotion.impressions }} views · {{ launch.promotion.clicks }} clicks
              </span>
            </span>
          </label>

          <p v-if="pushNow" class="rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-sm text-amber-200">
            The start time has passed, so saving will send the push to everyone right away.
          </p>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              :disabled="saving || !dirty"
              class="rounded-xl bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-50"
              @click="save"
            >
              {{ saving ? 'Saving…' : 'Save' }}
            </button>
            <span class="text-sm text-zinc-400">{{ summary }}</span>
          </div>
        </div>
      </div>

      <!-- Promotional material -->
      <div class="space-y-4">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <h3 class="text-lg font-bold text-white">Promotional material</h3>
          <p class="text-xs text-zinc-500">Edit the text in the <NuxtLink :to="tabLink('news')" class="underline">News</NuxtLink> and <NuxtLink :to="tabLink('promotions')" class="underline">Promotions</NuxtLink> tabs; the switch and dates here override theirs.</p>
        </div>

        <div class="grid gap-5 lg:grid-cols-2">
          <div class="space-y-3 rounded-2xl border border-white/[0.07] bg-zinc-950 p-5">
            <p class="text-xs font-bold uppercase tracking-wide text-zinc-500">Push notification</p>
            <div class="flex gap-3 rounded-2xl bg-zinc-800/80 p-3">
              <img src="/favicon.ico" alt="" class="mt-0.5 h-8 w-8 rounded-lg bg-black p-1" />
              <div class="min-w-0">
                <p class="text-xs text-zinc-400">GilTube · {{ form.starts ? formatLocal(form.starts) : '' }}</p>
                <p class="truncate text-sm font-semibold text-white">{{ launch.news?.title }}</p>
                <p class="line-clamp-2 text-sm text-zinc-300">{{ pushBody }}</p>
              </div>
            </div>
            <p class="pt-2 text-xs font-bold uppercase tracking-wide text-zinc-500">News post</p>
            <div class="rounded-xl border border-white/[0.07] bg-black/40 p-4">
              <p class="text-lg font-bold text-white">{{ launch.news?.title }}</p>
              <p class="mt-2 whitespace-pre-line text-sm text-zinc-300">{{ launch.news?.body.replace(/\*\*/g, '') }}</p>
              <span class="mt-3 inline-block rounded-lg bg-red-600 px-3 py-1.5 text-sm font-bold text-white">Ver mi Wrapped</span>
            </div>
          </div>

          <div class="space-y-3 rounded-2xl border border-white/[0.07] bg-zinc-950 p-5">
            <p class="text-xs font-bold uppercase tracking-wide text-zinc-500">Link preview (WhatsApp, X, Discord…)</p>
            <img :src="`/wrapped/og-${launch.year}.png`" alt="" class="w-full rounded-xl border border-white/10" />
            <p class="text-xs text-zinc-500">Shown when someone shares a /wrapped link.</p>
            <p class="pt-2 text-xs font-bold uppercase tracking-wide text-zinc-500">Try it as someone else</p>
            <form class="flex gap-2" @submit.prevent="previewAs">
              <input v-model="previewUser" placeholder="username" class="min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white" />
              <button type="submit" class="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-bold text-white hover:bg-zinc-700">Open</button>
            </form>
          </div>
        </div>

        <div v-if="promo" class="space-y-3 rounded-2xl border border-white/[0.07] bg-zinc-950 p-5">
          <div class="flex items-center justify-between gap-3">
            <p class="text-xs font-bold uppercase tracking-wide text-zinc-500">Home banner</p>
            <div class="flex gap-1 text-xs">
              <button v-for="lang in ['en', 'es']" :key="lang" type="button" class="rounded px-2 py-1 font-bold uppercase" :class="bannerLang === lang ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'" @click="bannerLang = lang">{{ lang }}</button>
            </div>
          </div>
          <WrappedPromo :promo="localizePromotion(promo, bannerLang)" preview />
          <div class="max-w-sm">
            <WrappedPromo :promo="localizePromotion(promo, bannerLang)" preview />
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useLocalePath } from '#i18n'
import WrappedPromo from '~/app/components/promo/WrappedPromo.vue'
import { listAdminPromotions, localizePromotion, type Promotion } from '~/app/service/promotions'
import { getWrappedLaunch, saveWrappedLaunch, type WrappedLaunch } from '~/app/service/wrapped'

const localePath = useLocalePath()

const launch = ref<WrappedLaunch | null>(null)
const promo = ref<Promotion | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const message = ref('')
const previewUser = ref('')
const bannerLang = ref('es')
const form = reactive({ enabled: false, starts: '', ends: '', announce: true, banner: true })

// Wrapped runs on Mexico City time, UTC−6 with no DST.
const OFFSET_MS = 6 * 3600 * 1000
const toLocalInput = (iso: string) => new Date(new Date(iso).getTime() - OFFSET_MS).toISOString().slice(0, 16)
const fromLocalInput = (value: string) => new Date(`${value}:00-06:00`).toISOString()
const formatLocal = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' }).format(new Date(fromLocalInput(value)))
const formatDate = (iso: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' }).format(new Date(iso))
const errorText = (err: any, fallback: string) => err?.response?.data?.error || err?.message || fallback
const tabLink = (tab: string) => localePath(`/admin?tab=${tab}`)

const fill = (value: WrappedLaunch) => {
  launch.value = value
  Object.assign(form, { enabled: value.enabled, starts: toLocalInput(value.starts_at), ends: toLocalInput(value.ends_at), announce: value.announce, banner: value.banner })
}

const load = async () => {
  loading.value = true
  try {
    fill(await getWrappedLaunch())
    const id = launch.value?.promotion?.id
    if (id) promo.value = (await listAdminPromotions()).promotions.find(item => item.id === id) || null
  } catch (err: any) {
    error.value = errorText(err, 'Failed to load Wrapped settings')
  } finally {
    loading.value = false
  }
}

onMounted(load)

const dirty = computed(() => !!launch.value && (
  form.enabled !== launch.value.enabled || form.announce !== launch.value.announce || form.banner !== launch.value.banner
  || form.starts !== toLocalInput(launch.value.starts_at) || form.ends !== toLocalInput(launch.value.ends_at)))

const startsMs = computed(() => form.starts ? new Date(fromLocalInput(form.starts)).getTime() : 0)
const pushNow = computed(() => form.enabled && form.announce && !launch.value?.news?.notified_at && startsMs.value <= Date.now())

const pushBody = computed(() => (launch.value?.news?.body || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').slice(0, 160))

const state = computed(() => {
  const value = launch.value
  if (!value || !value.enabled) return 'off'
  const now = Date.now()
  if (now < new Date(value.starts_at).getTime()) return 'scheduled'
  if (now < new Date(value.ends_at).getTime()) return 'live'
  return 'ended'
})
const stateLabel = computed(() => ({ off: 'Off', scheduled: `Scheduled · ${formatDate(launch.value!.starts_at)}`, live: 'Live now', ended: 'Ended' })[state.value])
const stateClass = computed(() => ({ off: 'bg-zinc-800 text-zinc-300', scheduled: 'bg-amber-500/20 text-amber-200', live: 'bg-red-600 text-white', ended: 'bg-zinc-800 text-zinc-400' })[state.value])

const summary = computed(() => {
  if (!form.enabled) return 'Off: only admins can see it.'
  const parts = ['Wrapped']
  if (form.announce) parts.push('news + push')
  if (form.banner) parts.push('home banner')
  return `${parts.join(', ')} from ${form.starts ? formatLocal(form.starts) : '?'} to ${form.ends ? formatLocal(form.ends) : '?'}.`
})

const save = async () => {
  if (!launch.value || !form.starts || !form.ends) return
  if (pushNow.value && !confirm('This sends the push notification to every user now. Continue?')) return
  saving.value = true
  error.value = ''
  message.value = ''
  try {
    fill(await saveWrappedLaunch({
      year: launch.value.year,
      enabled: form.enabled,
      starts_at: fromLocalInput(form.starts),
      ends_at: fromLocalInput(form.ends),
      announce: form.announce,
      banner: form.banner,
    }))
    message.value = 'Saved.'
  } catch (err: any) {
    error.value = errorText(err, 'Failed to save')
  } finally {
    saving.value = false
  }
}

const previewAs = () => {
  const user = previewUser.value.trim()
  window.open(localePath(user ? `/wrapped?user=${encodeURIComponent(user)}` : '/wrapped'), '_blank')
}
</script>
