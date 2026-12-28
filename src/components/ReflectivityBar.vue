<script setup lang="ts">
import { computed } from 'vue'
import { rainColors, MAXZ_DBZ } from '@/rain'

const props = defineProps<{ layerId: string }>()
const showDbz = computed(() => props.layerId !== 'raincz' && props.layerId !== 'user-calc')
const rates: Record<number, number> = { 0: 0.1, 4: 1, 8: 10, 12: 100 }
</script>
<template>
  <div class="legend font-chivo right-3" :class="{ reflectivity: showDbz }">
    <div class="legend-units">
      <span v-if="showDbz">dBZ</span>
      <span>mm/h</span>
    </div>
    <div class="scale" :style="{ '--bands': rainColors.length }">
      <div v-for="(color, index) in rainColors" :key="color" class="band">
        <span v-if="showDbz">{{
          index === 0 && layerId === 'cappi2km' ? 7 : MAXZ_DBZ[index]
        }}</span>
        <i :style="{ backgroundColor: color }"></i>
        <span v-if="rates[index]">{{ rates[index] }}</span>
      </div>
    </div>
  </div>
</template>
