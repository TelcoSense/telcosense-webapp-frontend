import { watch } from 'vue'
import { useActiveLayer } from '@/composables/useActiveLayer'
import { useImageLayer } from '@/composables/useImageLayer'
import { useRealtime } from '@/composables/useRealtime'
import { useAuthStore } from '@/stores/auth'
import { useCmlDataStore } from '@/stores/cmlData'
import { useConfigStore } from '@/stores/config'
import { useLayersStore } from '@/stores/layers'
import { useLinksStore } from '@/stores/links'
import { useWeatherDataStore } from '@/stores/weatherData'

export function useMapTime(product: 'rain' | 'temp') {
  const config = useConfigStore()
  const layers = useLayersStore()
  const links = useLinksStore()
  const auth = useAuthStore()
  const weather = useWeatherDataStore()
  const cml = useCmlDataStore()
  const { activeLayerMain, activeLayerSecondary } = useActiveLayer()
  const { currentTimestamp, oneWeekAgoTimestamp } = useRealtime(1)

  watch([currentTimestamp, oneWeekAgoTimestamp, () => config.realtime], ([end, start, live]) => {
    if (live && start && end) config.$patch({ start, end })
  })

  // Ordinary realtime ticks are handled by the incremental frame sync.
  watch(
    [
      () => config.realtime,
      () => !config.realtime && config.start,
      () => !config.realtime && config.end,
    ],
    (_, __, onCleanup) => {
      const { start, end } = config
      if (!start || !end) return
      let stale = false
      onCleanup(() => {
        stale = true
      })
      config.mainLayerSwitcherVisible = false
      config.secondaryLayerSwitcherVisible = false
      if (product === 'rain') {
        layers.clearRainLayers(true)
        if (auth.hasFullLinkAccess) void links.fetchDrywet(start, end)
      } else {
        layers.clearTempLayers(true)
      }
      if (weather.stationIds.length) void weather.refresh(start, end)
      if (cml.cmlIds.length) void cml.refresh(start, end)

      // Changing bounds keeps the selected overlays, without enabling new ones.
      for (const target of ['main', 'secondary'] as const) {
        const active = target === 'main' ? activeLayerMain : activeLayerSecondary
        const id = active.value?.id
        if (!id) continue
        const layer = useImageLayer(target, id)
        void layer.fetchList(start, end).then(() => {
          if (stale || active.value?.id !== id || !layer.frames.value.length) return
          const primaryTime = activeLayerMain.value?.currentTimestamp
          if (target === 'secondary' && config.followPrimary && primaryTime) {
            void layer.showNearestTimestamp(primaryTime)
          } else {
            void layer.showFrame(layer.frames.value.length - 1)
          }
        })
      }
    },
  )
  return { currentTimestamp }
}
