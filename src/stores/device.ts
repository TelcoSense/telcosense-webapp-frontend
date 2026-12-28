import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useDeviceStore = defineStore('device', () => {
  const width = ref(window.innerWidth)
  const height = ref(window.innerHeight)
  const isMobile = computed(() => width.value < 768 || height.value < 520)
  const initialZoom = computed(() => {
    if (width.value >= 1240 && height.value >= 720) return 8
    if (width.value >= 620 && height.value >= 370) return 7
    return 6
  })

  function updateDevice() {
    width.value = window.innerWidth
    height.value = window.innerHeight
  }

  function startTracking() {
    updateDevice()
    window.addEventListener('resize', updateDevice)
  }

  function stopTracking() {
    window.removeEventListener('resize', updateDevice)
  }

  return {
    isMobile,
    initialZoom,
    startTracking,
    stopTracking,
  }
})
