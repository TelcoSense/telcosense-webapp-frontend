<script setup lang="ts">
import { rainColors, MERGE1H_MM } from '@/rain'
</script>
<template>
  <div class="legend font-chivo right-3">
    <div>mm</div>
    <div class="scale" :style="{ '--bands': rainColors.length }">
      <div v-for="(color, index) in rainColors" :key="color" class="band">
        <i :style="{ backgroundColor: color }"></i>
        <span>{{ MERGE1H_MM[index].toFixed(1) }}</span>
      </div>
    </div>
  </div>
</template>
