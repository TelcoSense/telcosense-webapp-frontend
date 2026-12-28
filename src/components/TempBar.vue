<script setup lang="ts">
import { computed, shallowRef, watchEffect } from 'vue'
import { chmiStops, frameStops, seasonalStops, telcoStops } from '@/temperature'

const props = defineProps<{
  layerId: string
  timestamp: string | null
  image?: HTMLImageElement
}>()

const palette = computed(() => (props.layerId === 'tempchmi' ? chmiStops : telcoStops))
const measured = shallowRef<ReturnType<typeof frameStops>>(null)
const stops = computed(() => measured.value ?? seasonalStops(palette.value, props.timestamp))
const canvas = document.createElement('canvas')
const context = canvas.getContext('2d', { willReadFrequently: true })

watchEffect((cleanup) => {
  const image = props.image
  const colors = palette.value
  measured.value = null
  if (!image || !context) return

  function update() {
    if (!image || !context) return
    const { naturalWidth: width, naturalHeight: height } = image
    if (!width || !height) return
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    try {
      context.clearRect(0, 0, width, height)
      context.drawImage(image, 0, 0)
      measured.value = frameStops(colors, context.getImageData(0, 0, width, height).data)
    } catch {
      measured.value = null
    }
  }

  image.addEventListener('load', update)
  cleanup(() => image.removeEventListener('load', update))
  if (image.complete) update()
})
</script>
<template>
  <div class="legend temperature-legend font-chivo right-3">
    <div>°C</div>
    <div class="scale" :style="{ '--bands': stops.length }">
      <div
        v-for="(stop, index) in stops"
        :key="stop.value"
        class="band"
        :title="stop.value + ' °C'"
      >
        <i :style="{ backgroundColor: stop.color }"></i>
        <span
          v-if="
            index === 0 ||
            index === stops.length - 1 ||
            stops.length <= 10 ||
            (index > 1 && index < stops.length - 2 && index % Math.ceil(stops.length / 7) === 0)
          "
        >
          {{ stop.value }}
        </span>
      </div>
    </div>
  </div>
</template>
