<script setup lang="ts">
import { t } from '@/locale'
import { Layers, Lock, LockOpen } from 'lucide-vue-next'
import { useConfigStore } from '@/stores/config'
const config = useConfigStore()
</script>
<template>
  <div class="map-tools secondary" role="group" :aria-label="t('Comparison controls')">
    <button
      id="layer-button-secondary"
      :aria-label="t('Comparison layers')"
      :title="t('Comparison layers')"
      :aria-expanded="config.secondaryLayerSwitcherVisible"
      @click="config.secondaryLayerSwitcherVisible = !config.secondaryLayerSwitcherVisible"
    >
      <Layers />
    </button>
    <button
      :aria-label="t('Synchronize maps')"
      :title="t('Synchronize maps')"
      :aria-pressed="config.followPrimary"
      @click="config.followPrimary = !config.followPrimary"
    >
      <Lock v-if="config.followPrimary" /><LockOpen v-else />
    </button>
  </div>
</template>
