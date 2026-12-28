<script setup lang="ts">
import { Layers, Lock, LockOpen } from 'lucide-vue-next'
import { useConfigStore } from '@/stores/config'
const config = useConfigStore()
</script>
<template>
  <div class="map-tools secondary" role="group" aria-label="Comparison controls">
    <button
      id="layer-button-secondary"
      aria-label="Comparison layers"
      title="Comparison layers"
      :aria-expanded="config.secondaryLayerSwitcherVisible"
      @click="config.secondaryLayerSwitcherVisible = !config.secondaryLayerSwitcherVisible"
    >
      <Layers />
    </button>
    <button
      aria-label="Synchronize maps"
      title="Synchronize maps"
      :aria-pressed="config.followPrimary"
      @click="config.followPrimary = !config.followPrimary"
    >
      <Lock v-if="config.followPrimary" /><LockOpen v-else />
    </button>
  </div>
</template>
