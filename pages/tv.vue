<template>
  <div class="fixed inset-0 flex items-center justify-center overflow-y-auto bg-zinc-950 p-4">
    <div class="w-full max-w-sm py-10">
      <div class="mb-8">
        <img src="../assets/logowhsmall.png" alt="GilTube" class="gt-logo-on-dark h-8 w-auto" />
        <img src="../assets/logoblsmall.png" alt="GilTube" class="gt-logo-on-light h-8 w-auto" />
      </div>

      <div v-if="!ready" class="h-40" />

      <!-- Signed out: sign in, then come straight back here with the code. -->
      <section v-else-if="!signedIn">
        <h1 class="text-2xl font-semibold tracking-tight">{{ t('tvConnect.signedOutTitle') }}</h1>
        <p class="mt-3 text-sm leading-6 text-zinc-400">{{ t('tvConnect.signedOutBody') }}</p>
        <NuxtLink :to="loginLink" class="gt-button gt-button--primary mt-6 w-full">{{ t('tvConnect.signIn') }}</NuxtLink>
      </section>

      <section v-else-if="step === 'done'" class="text-center">
        <div class="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full" :class="outcome === 'approved' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-zinc-800 text-zinc-300'">
          <svg v-if="outcome === 'approved'" class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" /></svg>
          <svg v-else class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
        </div>
        <h1 class="text-2xl font-semibold tracking-tight">{{ outcome === 'approved' ? t('tvConnect.approvedTitle') : t('tvConnect.deniedTitle') }}</h1>
        <p class="mt-3 text-sm leading-6 text-zinc-400">{{ outcome === 'approved' ? t('tvConnect.approvedBody') : t('tvConnect.deniedBody') }}</p>
        <button type="button" class="mt-6 text-sm text-zinc-400 transition hover:text-white" @click="reset">{{ t('tvConnect.another') }}</button>
      </section>

      <section v-else-if="step === 'confirm' && request">
        <h1 class="text-2xl font-semibold tracking-tight">{{ t('tvConnect.confirmTitle') }}</h1>
        <div class="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div class="flex items-center gap-3">
            <svg class="h-8 w-8 flex-none text-zinc-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="13" rx="2" stroke-width="1.8" /><path stroke-linecap="round" stroke-width="1.8" d="M8 20.5h8" /></svg>
            <div class="min-w-0">
              <p class="truncate font-semibold">{{ request.device_name || t('tvConnect.unknownDevice') }}</p>
              <p class="font-mono text-sm tracking-widest text-zinc-400">{{ t('tvConnect.code') }}: {{ request.user_code }}</p>
            </div>
          </div>
        </div>
        <p class="mt-4 text-sm leading-6 text-zinc-400">{{ t('tvConnect.confirmBody', { device: request.device_name || t('tvConnect.unknownDevice'), username }) }}</p>
        <p v-if="error" class="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{{ error }}</p>
        <div class="mt-6 space-y-3">
          <button type="button" class="gt-button gt-button--primary w-full" :disabled="working" @click="decide(true)">
            {{ working ? t('tvConnect.working') : t('tvConnect.approve') }}
          </button>
          <button type="button" class="gt-button gt-button--secondary w-full" :disabled="working" @click="decide(false)">
            {{ t('tvConnect.deny') }}
          </button>
        </div>
      </section>

      <section v-else>
        <h1 class="text-2xl font-semibold tracking-tight">{{ t('tvConnect.title') }}</h1>
        <p class="mt-3 text-sm leading-6 text-zinc-400">{{ t('tvConnect.intro') }}</p>
        <form class="mt-6 space-y-4" @submit.prevent="lookup">
          <label class="block text-sm font-bold" for="tv-code">{{ t('tvConnect.codeLabel') }}</label>
          <input
            id="tv-code"
            v-model="codeInput"
            class="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-center font-mono text-2xl uppercase tracking-[0.3em] text-white outline-none focus:border-zinc-400"
            :placeholder="t('tvConnect.codePlaceholder')"
            autocomplete="one-time-code"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="12"
            @input="formatInput"
          >
          <p v-if="error" class="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{{ error }}</p>
          <button type="submit" class="gt-button gt-button--primary w-full" :disabled="working">
            {{ working ? t('tvConnect.checking') : t('tvConnect.continue') }}
          </button>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#i18n'
import { approveDeviceAuth, lookupDeviceAuth, type DeviceAuthRequest } from '~/app/service/auth'
import { useMetaTags } from '~/app/composables/useMetaTags'

definePageMeta({ layout: 'blank' })

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

useMetaTags({
  title: t('tvConnect.metaTitle'),
  description: t('tvConnect.metaDescription'),
})

const codeAlphabet = /[^BCDFGHJKLMNPQRSTVWXZ]/g
const cleanCode = (value: string) => value.toUpperCase().replace(codeAlphabet, '').slice(0, 8)
const pretty = (code: string) => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code)

const ready = ref(false)
const signedIn = ref(false)
const username = ref('')
const step = ref<'enter' | 'confirm' | 'done'>('enter')
const outcome = ref<'approved' | 'denied'>('approved')
const codeInput = ref(pretty(cleanCode(String(route.query.code || ''))))
const request = ref<DeviceAuthRequest | null>(null)
const working = ref(false)
const error = ref('')

const loginLink = computed(() => {
  const code = cleanCode(codeInput.value)
  const back = `${localePath('/tv')}${code ? `?code=${code}` : ''}`
  return `${localePath('/login')}?redirect=${encodeURIComponent(back)}`
})

const formatInput = () => {
  codeInput.value = pretty(cleanCode(codeInput.value))
}

const messageFor = (err: any) => {
  const status = err?.response?.status
  if (status === 401) {
    signedIn.value = false
    return ''
  }
  return err?.response?.data?.error || t('tvConnect.errors.generic')
}

const lookup = async () => {
  error.value = ''
  const code = cleanCode(codeInput.value)
  if (code.length !== 8) {
    error.value = t('tvConnect.errors.invalid')
    return
  }
  working.value = true
  try {
    request.value = await lookupDeviceAuth(code)
    step.value = 'confirm'
  } catch (err) {
    error.value = messageFor(err)
  } finally {
    working.value = false
  }
}

const decide = async (approve: boolean) => {
  if (!request.value) return
  error.value = ''
  working.value = true
  try {
    const res = await approveDeviceAuth(request.value.user_code, approve)
    outcome.value = res.status
    step.value = 'done'
  } catch (err) {
    error.value = messageFor(err)
  } finally {
    working.value = false
  }
}

const reset = () => {
  codeInput.value = ''
  request.value = null
  error.value = ''
  step.value = 'enter'
}

onMounted(() => {
  signedIn.value = !!localStorage.getItem('session_token')
  username.value = localStorage.getItem('username') || ''
  ready.value = true
  // Arrived from the TV's QR code: skip straight to the confirmation.
  if (signedIn.value && cleanCode(codeInput.value).length === 8) void lookup()
})
</script>
