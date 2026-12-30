<script setup lang="ts">
import { computed } from 'vue'
import { rainScale } from '@/rain'

const props = defineProps<{ layerId: string }>()
const stops = computed(() => rainScale(props.layerId))
</script>
<template>
  <div class="legend font-chivo right-3">
    <div>mm</div>
    <div class="scale" :style="{ '--bands': stops.length }">
      <div v-for="{ color, value } in stops" :key="color" class="band">
        <i :style="{ backgroundColor: color }"></i>
        <span>{{ value }}</span>
      </div>
    </div>
  </div>
</template>
