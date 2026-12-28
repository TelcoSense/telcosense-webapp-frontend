import { computed, ref, shallowRef, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { useDocumentVisibility } from '@vueuse/core'
import { skyAt } from '@/meteo/sky.js'
import { stationHistory } from '@/meteo/history'

export function useStation(inView: Ref<boolean>) {
  const clockTime = ref(Date.now())
  const reading = ref<Record<string, unknown> | null>(null)
  const history = shallowRef<ReturnType<typeof stationHistory>>()
  const status = ref('Loading station readings')
  const scene = computed(() => skyAt(clockTime.value, reading.value))
  const visibility = useDocumentVisibility()
  let timer: number
  let request: AbortController | undefined
  const retryAt = { meteo: 0, graph: 0 }

  async function update(endpoint: keyof typeof retryAt) {
    const controller = new AbortController()
    request = controller
    const timeout = window.setTimeout(() => controller.abort(), 10000)
    try {
      const response = await fetch('https://meteo.telcosense.cz/api/' + endpoint, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      })
      // Leave denied requests alone until the page is reloaded.
      if ([401, 403, 429].includes(response.status)) retryAt[endpoint] = Infinity
      if (!response.ok) throw new Error()
      const data = await response.json()
      if (endpoint === 'graph') {
        history.value = stationHistory(data)
      } else {
        if (!['temp', 'humi', 'rainSum', 'windSpeed'].some((key) => Number.isFinite(data?.[key])))
          throw new Error()
        reading.value = data
      }
      retryAt[endpoint] = Date.now() + 60000
    } catch {
      history.value = undefined
      if (endpoint === 'meteo') {
        reading.value = null
        status.value = 'Live readings unavailable'
      }
      retryAt[endpoint] = Math.max(retryAt[endpoint], Date.now() + 300000)
    } finally {
      clearTimeout(timeout)
      request = undefined
    }
  }

  async function refresh() {
    if (visibility.value !== 'visible') return
    const time = Date.now()
    clockTime.value = time
    if (request) return
    if (time >= retryAt.meteo) await update('meteo')
    if (reading.value && inView.value && time >= retryAt.graph) await update('graph')
  }
  onMounted(() => {
    refresh()
    timer = window.setInterval(refresh, 1000)
  })
  watch([visibility, inView], refresh)
  onBeforeUnmount(() => {
    clearInterval(timer)
    request?.abort()
  })

  return { scene, reading, history, clockTime, status }
}
