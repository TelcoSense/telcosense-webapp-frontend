<script setup lang="ts">
import { t } from '@/locale'
import { useActiveLayer } from '@/composables/useActiveLayer'
import { useImageLayer } from '@/composables/useImageLayer'
import { useMap } from '@/composables/useMap'
import type { Map } from 'leaflet'
import { useDeviceStore } from '@/stores/device'
import { useConfigStore } from '@/stores/config'

import type { ImageSequenceLayer } from '@/composables/useImageSequenceLayer'
import type { PropType } from 'vue'

import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'

const props = defineProps({
  mapTarget: {
    type: String as PropType<'main' | 'secondary'>,
    default: 'main',
  },
})

const {
  activeLayerMain,
  setMainLayer,
  hideMainLayer,

  activeLayerSecondary,
  setSecondaryLayer,
  hideSecondaryLayer,
} = useActiveLayer()

const activeLayer = computed(() =>
  props.mapTarget === 'main' ? activeLayerMain.value : activeLayerSecondary.value,
)

function setLayerForTarget(layer: ImageSequenceLayer, id: string, name: string) {
  if (props.mapTarget === 'main') {
    setMainLayer(layer, id, name)
  } else {
    setSecondaryLayer(layer, id, name, activeLayerMain.value?.currentTimestamp ?? null)
  }
}

function hideLayerForTarget() {
  if (props.mapTarget === 'main') hideMainLayer()
  else hideSecondaryLayer()
}

const config = useConfigStore()
const device = useDeviceStore()
const route = useRoute()

const layers = [
  {
    id: 'maxz',
    label: 'MAXZ',
    group: 'CHMI',
    layer: computed(() => useImageLayer(props.mapTarget, 'maxz')),
    showOnRoutes: ['rain'],
  },
  {
    id: 'cappi2km',
    label: 'PseudoCAPPI 2 km',
    group: 'CHMI',
    layer: computed(() => useImageLayer(props.mapTarget, 'cappi2km')),
    showOnRoutes: ['rain'],
  },
  {
    id: 'merge1h',
    label: 'MERGE1H',
    group: 'CHMI',
    layer: computed(() => useImageLayer(props.mapTarget, 'merge1h')),
    showOnRoutes: ['rain'],
  },
  {
    id: 'raincz',
    label: 'Rain intensity',
    group: 'TelcoRain',
    layer: computed(() => useImageLayer(props.mapTarget, 'raincz')),
    showOnRoutes: ['rain'],
  },
  {
    id: 'tempcz',
    label: 'Air temperature',
    group: 'TelcoTemp',
    layer: computed(() => useImageLayer(props.mapTarget, 'tempcz')),
    showOnRoutes: ['temp'],
  },
  {
    id: 'tempchmi',
    label: 'Air temperature',
    group: 'CHMI',
    layer: computed(() => useImageLayer(props.mapTarget, 'tempchmi')),
    showOnRoutes: ['temp'],
  },
]

function toggleLayer(id: string, name: string, layerRef: { value: ImageSequenceLayer }) {
  if (device.isMobile) config.mainLayerSwitcherVisible = false
  config.setLayerSwitchedTime()
  const layer = layerRef.value

  if (activeLayer.value?.id === id) {
    hideLayerForTarget()
  } else {
    config.layerControlsVisible = true
    config.barVisible = true
    setLayerForTarget(layer, id, name)
  }
}

const isCustomRangeUnset = computed(() => !config.start && !config.end && !config.realtime)

const currentRouteName = computed(() => route.name as string)

function isActive(id: string) {
  return activeLayer.value?.id === id
}

function isLayerLoading(id: string, layerRef: { value: ImageSequenceLayer }) {
  const layer = layerRef.value
  return layer.loading.value || (isActive(id) && layer.frameLoading.value)
}

function isLayerDisabled(layerRef: { value: ImageSequenceLayer }) {
  return layerRef.value.frames.value.length === 0 || isCustomRangeUnset.value
}

const sections = computed(() =>
  ['CHMI', 'TelcoRain', 'TelcoTemp']
    .map((group) => ({
      group,
      items: layers.filter(
        (l) => l.group === group && l.showOnRoutes.includes(currentRouteName.value),
      ),
    }))
    .filter((section) => section.items.length),
)

// Opening the picker loads availability only. Selecting a layer starts image requests.
onMounted(() => {
  const { primaryMap, secondaryMap } = useMap()
  const map = props.mapTarget === 'main' ? primaryMap.value : secondaryMap.value
  if (!map) return
  for (const { items } of sections.value) {
    for (const item of items) {
      const layer = item.layer.value
      layer.setMap(map as Map)
      if (!layer.frames.value.length && !layer.loading.value) {
        void layer.fetchList(config.start, config.end)
      }
    }
  }
})
</script>
<template>
  <section class="panel layer-switcher" :aria-label="t('Available layers')">
    <h3 class="h4">{{ t('Map layers') }}</h3>
    <div v-for="section in sections" :key="section.group">
      <h4 class="eyebrow">{{ section.group === 'CHMI' ? 'ČHMÚ' : section.group }}</h4>
      <button
        v-for="{ id, label, layer } in section.items"
        :key="id"
        @click="toggleLayer(id, label, layer)"
        :aria-pressed="isActive(id)"
        :disabled="!isActive(id) && isLayerDisabled(layer)"
        class="button"
      >
        {{ t(label) }}
        <span v-if="isLayerLoading(id, layer)" class="caption">{{ t('Loading…') }}</span>
        <span v-else-if="layer.value.error.value" class="caption">{{ t('Unavailable') }}</span>
        <span v-else-if="isLayerDisabled(layer)" class="caption">{{
          isCustomRangeUnset ? t('Select dates') : t('No frames')
        }}</span>
      </button>
    </div>
  </section>
</template>
