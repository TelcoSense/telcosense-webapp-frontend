<script setup lang="ts">
import { mapProducts } from '@/mapProducts'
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

const sections = computed(() => {
  const products = mapProducts[currentRouteName.value === 'rain' ? 'rain' : 'temp']
  return [...new Set(products.map((product) => product.group))].map((group) => ({
    group,
    items: products
      .filter((product) => product.group === group)
      .map((product) => ({
        ...product,
        layer: computed(() => useImageLayer(props.mapTarget, product.id)),
      })),
  }))
})

// Only fetch the frame lists here. Selecting a layer starts PNG requests.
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
      <h4 class="eyebrow">{{ section.group }}</h4>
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
