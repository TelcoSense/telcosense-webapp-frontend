<script setup lang="ts">
import { computed } from 'vue'
import { rainScale } from '@/rain'

const props = defineProps<{ layerId: string }>()
const showDbz = computed(() => props.layerId !== 'raincz' && props.layerId !== 'user-calc')
const stops = computed(() => rainScale(props.layerId))
const rates: Record<number, number> = { 0: 0.1, 4: 1, 8: 10, 12: 100 }
</script>
<template>
  <div class="legend font-chivo right-3" :class="{ reflectivity: showDbz }">
    <div class="legend-units">
      <span v-if="showDbz">dBZ</span>
      <span>mm h⁻¹</span>
    </div>
    <div class="scale" :style="{ '--bands': stops.length }">
      <div v-for="({ color, value }, index) in stops" :key="color" class="band">
        <span v-if="showDbz">{{ value }}</span>
        <i :style="{ backgroundColor: color }"></i>
        <span v-if="!showDbz">{{ Number(value.toPrecision(3)) }}</span>
        <span v-else-if="rates[index]">{{ rates[index] }}</span>
      </div>
    </div>
  </div>
</template>
