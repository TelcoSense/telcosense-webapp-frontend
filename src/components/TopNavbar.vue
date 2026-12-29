<script setup lang="ts">
import { cs, t } from '@/locale'
import LanguageToggle from '@/components/LanguageToggle.vue'
import axios from 'axios'

import { api } from '@/api'
import getSecureConfig from '@/cookies'
import { useRoute, useRouter } from 'vue-router'

import { useActiveLayer } from '@/composables/useActiveLayer'
import { useTokenCountdown } from '@/composables/useTokenCountdown'

import { useAuthStore } from '@/stores/auth'
import { useCmlDataStore } from '@/stores/cmlData'
import { useConfigStore } from '@/stores/config'
import { useLinksStore } from '@/stores/links'
import { useWeatherDataStore } from '@/stores/weatherData'
import { useWeatherStationsStore } from '@/stores/weatherStations'
import { resetSessionState } from '@/utils/resetSessionState'

import AdminPanel from '@/components/AdminPanel.vue'
import MapTimeRange from '@/components/MapTimeRange.vue'
import DatetimeToggle from '@/components/DatetimeToggle.vue'

import { UserRound } from 'lucide-vue-next'
import { onClickOutside } from '@vueuse/core'
import { computed, ref, useTemplateRef, watchEffect } from 'vue'

const TOKEN_WARNING_SECONDS = 15 * 60

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const weatherStations = useWeatherStationsStore()
const links = useLinksStore()
const weatherData = useWeatherDataStore()
const cmlData = useCmlDataStore()
const config = useConfigStore()

const { clearMainLayer, clearSecondaryLayer } = useActiveLayer()
const { remainingTime, resetRemaining } = useTokenCountdown()

const expiryWarning = computed(() => {
  if (!auth.isLoggedIn) return ''
  if (remainingTime.value === null || remainingTime.value > TOKEN_WARNING_SECONDS) {
    return ''
  }

  const minutesLeft = Math.max(1, Math.ceil(remainingTime.value / 60))
  if (cs.value)
    return `Pokud další požadavek neobnoví platnost tokenu, vyprší přibližně za ${minutesLeft} min.`
  return `Token expires in about ${minutesLeft} min unless another request refreshes it.`
})

function resetData() {
  weatherStations.$reset()
  weatherData.$reset()
  links.$reset()
  cmlData.$reset()
  config.$reset()
  clearMainLayer()
  clearSecondaryLayer()
}

async function logout() {
  try {
    const res = await api.post('/logout', {}, getSecureConfig())
    if (res.data.message === 'Logout successful') {
      adminPanelVisible.value = false
      resetSessionState()
      resetRemaining()
      await router.replace({ name: 'login' })
    }
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      console.error('Caught error:', err.response.data.message)
      adminPanelVisible.value = false
      resetSessionState()
      resetRemaining()
      await router.push({ name: 'login' })
    } else {
      console.error('Unknown error:', err)
    }
  }
}

function pushToLogin() {
  adminPanelVisible.value = false
  resetData()
  router.push({ name: 'login' })
}

function toggleRoute() {
  const { datetimeFormat, realtime, start, end } = config
  adminPanelVisible.value = false
  resetData()
  config.datetimeFormat = datetimeFormat
  if (!realtime && start && end) config.setToHistoric(start, end)
  router.push({ name: route.name === 'rain' ? 'temp' : 'rain' })
}

const routeLabel = computed(() => {
  if (route.name === 'rain') return 'TelcoRain'
  if (route.name === 'temp') return 'TelcoTemp'
  return ''
})

watchEffect(() => {
  document.title = routeLabel.value
})

const menuVisible = ref(false)
const adminPanelVisible = ref(false)
const profileMenuWrapper = useTemplateRef<HTMLElement>('profileMenuWrapper')

onClickOutside(profileMenuWrapper, () => {
  menuVisible.value = false
})

function toggleAdminPanel() {
  adminPanelVisible.value = !adminPanelVisible.value
  menuVisible.value = false
}

function closeMenu() {
  menuVisible.value = false
  adminPanelVisible.value = false
}
</script>

<template>
  <header class="map-header" @keydown.esc="closeMenu">
    <button
      type="button"
      class="map-product"
      :title="route.name === 'rain' ? t('Switch to TelcoTemp') : t('Switch to TelcoRain')"
      @click="toggleRoute"
    >
      {{ routeLabel }}
    </button>
    <MapTimeRange />
    <DatetimeToggle />
    <LanguageToggle />
    <div ref="profileMenuWrapper" class="profile">
      <button
        class="button ghost"
        :aria-expanded="menuVisible"
        :aria-label="t('Account and settings')"
        :title="t('Account and settings')"
        @click="menuVisible = !menuVisible"
      >
        <UserRound :size="19" />
      </button>
      <div v-if="menuVisible" class="panel stack profile-menu">
        <div>
          {{ auth.username || t('Guest') }} <span class="muted">{{ auth.org }}</span>
        </div>
        <div v-if="expiryWarning" class="notice">{{ expiryWarning }}</div>
        <slot name="settings" />
        <button v-if="auth.canManageUsers" class="button" @click="toggleAdminPanel">
          {{ t('Admin panel') }}
        </button>
        <button v-if="auth.isLoggedIn" class="button primary" @click="logout">
          {{ t('Sign out') }}
        </button>
        <button v-else class="button primary" @click="pushToLogin">{{ t('Sign in') }}</button>
      </div>
    </div>
    <AdminPanel
      v-if="auth.canManageUsers && adminPanelVisible"
      @close="adminPanelVisible = false"
    />
  </header>
</template>
