<script setup lang="ts">
import { t } from '@/locale'
import {
  SatelliteDish,
  CloudSun,
  Columns2,
  ListFilter,
  Layers,
  Play,
  Ruler,
  ChartLine,
} from 'lucide-vue-next'
import { computed, watch } from 'vue'
import { useDeviceStore } from '@/stores/device'
import { useActiveLayer } from '@/composables/useActiveLayer'
import { useAuthStore } from '@/stores/auth'
import { useCmlDataStore } from '@/stores/cmlData'
import { useConfigStore } from '@/stores/config'
import { useLinksStore } from '@/stores/links'
import { useWeatherDataStore } from '@/stores/weatherData'
import { useWeatherStationsStore } from '@/stores/weatherStations'
const stations = useWeatherStationsStore()
const weather = useWeatherDataStore()
const cml = useCmlDataStore()
const links = useLinksStore()
const config = useConfigStore()
const auth = useAuthStore()
const { activeLayerMain } = useActiveLayer()

const device = useDeviceStore()
const canCompare = computed(() => !device.isMobile)
watch(
  canCompare,
  (available) => {
    if (!available && config.splitView) {
      config.secondaryLayerSwitcherVisible = false
      config.disableSplitView()
    }
  },
  { immediate: true },
)

function toggleControl(key: 'layerControlsVisible' | 'barVisible') {
  if (config.chartsCoverMap) {
    config.dataPlottingVisible = false
    config[key] = true
  } else {
    config[key] = !config[key]
  }
}

function toggleFilters() {
  config.linkFilterVisible = !config.linkFilterVisible
  config.mainLayerSwitcherVisible = false
}

function toggleLayers() {
  config.mainLayerSwitcherVisible = !config.mainLayerSwitcherVisible
  config.linkFilterVisible = false
}
</script>
<template>
  <div class="map-tools" role="group" :aria-label="t('Map controls')">
    <button
      v-if="links.hasLinks"
      :title="t('Microwave links')"
      :aria-label="t('Microwave links')"
      :aria-pressed="!links.hideAll"
      @click="links.hideAll = !links.hideAll"
    >
      <SatelliteDish />
    </button>
    <button
      v-if="stations.hasStations"
      :title="t('Weather stations')"
      :aria-label="t('Weather stations')"
      :aria-pressed="!stations.hideAll"
      @click="stations.hideAll = !stations.hideAll"
    >
      <CloudSun />
    </button>
    <button
      v-if="canCompare"
      :title="t('Compare maps')"
      :aria-label="t('Compare maps')"
      :aria-pressed="config.splitView"
      @click="config.toggleSplitView"
    >
      <Columns2 />
    </button>
    <button
      v-if="links.hasLinks && auth.hasFullLinkAccess"
      id="link-filter-button"
      :title="t('Filter links')"
      :aria-label="t('Filter links')"
      :aria-expanded="config.linkFilterVisible"
      @click="toggleFilters"
    >
      <ListFilter />
    </button>
    <button
      id="layer-button-main"
      :title="t('Map layers')"
      :aria-label="t('Map layers')"
      :aria-expanded="config.mainLayerSwitcherVisible"
      @click="toggleLayers"
    >
      <Layers />
    </button>
    <button
      v-if="activeLayerMain"
      :title="t('Playback controls')"
      :aria-label="t('Playback controls')"
      :aria-pressed="config.layerControlsVisible && !config.chartsCoverMap"
      @click="toggleControl('layerControlsVisible')"
    >
      <Play />
    </button>
    <button
      v-if="activeLayerMain"
      :title="t('Legend')"
      :aria-label="t('Legend')"
      :aria-pressed="config.showLegend"
      @click="toggleControl('barVisible')"
    >
      <Ruler />
    </button>
    <button
      v-if="(weather.stationIds.length || cml.cmlIds.length) && config.start && config.end"
      :title="t('Charts')"
      :aria-label="t('Charts')"
      :aria-expanded="config.dataPlottingVisible"
      @click="config.dataPlottingVisible = !config.dataPlottingVisible"
    >
      <ChartLine />
    </button>
    <slot name="down" />
  </div>
</template>
