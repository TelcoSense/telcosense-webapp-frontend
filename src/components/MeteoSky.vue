<script setup lang="ts">
import { computed, ref, watchEffect, watch, shallowRef, useId } from 'vue'
import { useElementSize, useElementVisibility, useDocumentVisibility } from '@vueuse/core'
import { previewMotion, useLandingMotion } from '@/composables/useLandingMotion'
import { cloudSpeed, paintSky, type Sky } from '@/meteo/sky.js'

import type { Rain } from '@/meteo/animation.js'

const props = defineProps<{ scene: Sky }>()
const id = 'brno-sky-' + useId()
const viewport = ref<HTMLDivElement>()
const renderer = shallowRef<Rain>()

const layer = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
const visible = useElementVisibility(layer)
const motion = useLandingMotion()
const tab = useDocumentVisibility()
const animate = computed(() => visible.value && tab.value === 'visible' && motion.value)

watchEffect(() => {
  if (layer.value) paintSky(layer.value, props.scene)
})

// Only the embedded station loads the original WebGL renderer. Keep the
// lightweight sky visible while it loads and on devices without WebGL.
const weather = computed(() => {
  const { count, drops, clouds, density } = props.scene
  return [count, ...drops, ...clouds, density].join('-')
})
const entered = ref(false)
watch(visible, (inView) => {
  if (inView) entered.value = true
})
const enabled = computed(() => motion.value && entered.value)
watch([viewport, enabled, weather], async ([target, run], _, cleanup) => {
  if (!target || !run) return
  let disposed = false
  cleanup(() => {
    disposed = true
    renderer.value?.dispose()
    renderer.value = undefined
  })
  try {
    const { Rain } = await import('@/meteo/animation.js')
    if (disposed) return
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', { alpha: true })
    if (!context) return
    const scene = props.scene
    renderer.value = new Rain(target, scene, context)
  } catch {
    // The animated CSS clouds and canvas precipitation remain available.
  }
})
watchEffect(() => {
  const sky = renderer.value
  if (!sky) return
  sky.setLighting(props.scene.lighting, props.scene.wind)
  if (animate.value) sky.resume()
  else sky.pause()
})

// Match the WebGL speed in the CSS fallback, including each photo's time offscreen.
const { width, height } = useElementSize(layer)
const cloudWidth = computed(() =>
  props.scene.clear ? Math.max(0.38 * width.value, 320) : 0.8 * width.value,
)
const cloudDepths = [0.74, 0.28, 0.5]
function cloudDuration(index: number) {
  const speed = cloudSpeed(props.scene.wind, cloudDepths[index] ?? 0.5)
  const pixelsPerSecond = (speed * Math.max(height.value, 1)) / 2
  return (width.value + cloudWidth.value) / pixelsPerSecond + 's'
}

// Use the dashboard's precipitation types with a small 2D layer for the landing page.
watch([canvas, animate, weather], ([el, active], _, cleanup) => {
  const scene = props.scene
  if (!el || !active || !scene.count) return
  const ctx = el.getContext('2d')
  if (!ctx) return
  const resize = new ResizeObserver(() => {
    el.width = el.clientWidth
    el.height = el.clientHeight
  })
  resize.observe(el)
  const particles = Array.from({ length: Math.ceil(scene.count / 7) }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    depth: 0.35 + Math.random() * 0.65,
    kind: scene.drops[i % scene.drops.length],
  }))
  let frame = 0
  let previous = performance.now()
  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    if (!el || !ctx || !el.width || !el.height || now - previous < 32) return
    const dt = Math.min(0.1, (now - previous) / 1000)
    previous = now
    ctx.clearRect(0, 0, el.width, el.height)
    ctx.fillStyle = ctx.strokeStyle = props.scene.lighting.precipitation
    for (const p of particles) {
      const rain = p.kind === 'drop'
      const snow = p.kind === 'snowflake'
      const dx = (props.scene.wind * 12 + (snow ? Math.sin(now / 800 + p.y * 5) * 15 : 0)) * p.depth
      const dy = (rain ? 540 : snow ? 48 : 240) * p.depth
      p.x = (p.x + (dt * dx) / el.width + 1) % 1
      p.y = (p.y + (dt * dy) / el.height) % 1
      const x = p.x * el.width
      const y = p.y * el.height
      ctx.globalAlpha = 0.6 * p.depth
      ctx.beginPath()
      if (rain) {
        ctx.moveTo(x, y)
        ctx.lineTo(x + dx * 0.018, y + dy * 0.018)
        ctx.stroke()
      } else {
        ctx.arc(x, y, (snow ? 2 : 1.2) * p.depth, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
  }
  frame = requestAnimationFrame(draw)
  cleanup(() => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    ctx.clearRect(0, 0, el.width, el.height)
  })
})
</script>
<template>
  <div
    class="sky"
    aria-hidden="true"
    :class="{ still: !animate, clear: scene.clear, fog: scene.fog }"
  >
    <div class="atmosphere" :id="id" ref="layer"></div>
    <div class="viewport" ref="viewport"></div>
    <div
      v-if="!renderer"
      class="clouds"
      :style="{
        filter: 'brightness(' + parseInt(scene.lighting.cloud.slice(3, 5), 16) / 255 + ')',
        '--direction': scene.wind < 0 ? 'reverse' : 'normal',
        '--cloud-width': cloudWidth + 'px',
      }"
    >
      <img
        :data-motion-preview="previewMotion || undefined"
        v-for="(name, index) in scene.clouds"
        :style="{ '--duration': cloudDuration(index) }"
        :key="name"
        alt=""
        :src="'/sky/' + name + '.webp'"
      />
    </div>
    <canvas v-if="!renderer && scene.count" ref="canvas"></canvas>
  </div>
</template>
<style scoped>
.sky,
.atmosphere,
.clouds,
.viewport,
.viewport :deep(canvas),
canvas,
.atmosphere :deep(.sky-stars) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}
.sky {
  container-type: inline-size;
  background: var(--gradient-blue-hour);
  --moon-diameter: clamp(16px, 4cqw, 24px);
  --solar-halo: calc(10 * var(--moon-diameter));
  --lunar-halo: calc(5 * var(--moon-diameter));
}
.atmosphere :deep(.sky-moon) {
  position: absolute;
  width: 100%;
  height: var(--moon-diameter);
  transform: translate(-50%, -50%);
}
.clouds img {
  position: absolute;
  width: var(--cloud-width);
  top: -12%;
  max-width: none;
  opacity: 0.83;
  animation: drift var(--duration) linear infinite var(--direction);
  animation-delay: calc(-0.22 * var(--duration));
}
.clouds img:nth-child(2) {
  top: 18%;
  animation-delay: calc(-0.55 * var(--duration));
}
.clouds img:nth-child(3) {
  top: 0;
  animation-delay: calc(-0.78 * var(--duration));
}
.clear img {
  opacity: 0.68;
}
.clear img:nth-child(2) {
  top: 56%;
}
.fog img {
  opacity: 0.35;
}
.still img {
  animation-play-state: paused;
}
@keyframes drift {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100cqw);
  }
}
@media (prefers-reduced-motion: reduce) {
  .still .clouds img {
    left: -6%;
  }
  .still .clouds img:nth-child(2) {
    left: 34%;
  }
  .still .clouds img:nth-child(3) {
    left: 73%;
  }
}
</style>
